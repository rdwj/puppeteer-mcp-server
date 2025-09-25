#!/usr/bin/env python3
"""
Cyber Game Traffic Orchestrator
Manages traffic generation across multiple MCP browser pods
"""

import asyncio
import random
import time
import json
import yaml
import click
import aiohttp
from datetime import datetime, timedelta
from typing import List, Dict, Any, Optional
from pathlib import Path
from rich.console import Console
from rich.table import Table
from rich.live import Live
from rich.layout import Layout
from rich.panel import Panel
from rich.progress import Progress, SpinnerColumn, TextColumn
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from prometheus_client import Counter, Gauge, Histogram, start_http_server

# Initialize Rich console for pretty output
console = Console()

# Prometheus metrics
request_counter = Counter('traffic_requests_total', 'Total number of requests', ['status', 'persona'])
active_sessions = Gauge('active_browser_sessions', 'Number of active browser sessions')
response_time = Histogram('request_duration_seconds', 'Request duration in seconds')
error_counter = Counter('traffic_errors_total', 'Total number of errors', ['error_type'])


class TrafficOrchestrator:
    """Main orchestrator for traffic generation"""

    def __init__(self, config_path: str):
        self.config = self._load_config(config_path)
        self.session: Optional[aiohttp.ClientSession] = None
        self.scheduler = AsyncIOScheduler()
        self.active_tasks: List[asyncio.Task] = []
        self.stats = {
            'total_requests': 0,
            'successful_requests': 0,
            'failed_requests': 0,
            'active_pods': 0,
            'start_time': None
        }
        self.patterns = {}
        self.is_running = False
        self._load_patterns()

    def _load_config(self, config_path: str) -> Dict:
        """Load configuration from YAML file"""
        with open(config_path, 'r') as f:
            return yaml.safe_load(f)

    def _load_patterns(self):
        """Load traffic patterns from YAML files"""
        pattern_dir = Path('patterns')
        for pattern_file in pattern_dir.glob('*.yaml'):
            with open(pattern_file, 'r') as f:
                pattern_name = pattern_file.stem
                self.patterns[pattern_name] = yaml.safe_load(f)
                console.print(f"[green]Loaded pattern:[/green] {pattern_name}")

    async def start(self):
        """Start the orchestrator"""
        console.print("[bold green]Starting Traffic Orchestrator...[/bold green]")

        # Initialize HTTP session
        timeout = aiohttp.ClientTimeout(total=self.config['orchestrator']['default_timeout'])
        self.session = aiohttp.ClientSession(timeout=timeout)

        # Start Prometheus metrics server
        start_http_server(self.config['monitoring']['metrics_port'])
        console.print(f"[cyan]Metrics available at http://localhost:{self.config['monitoring']['metrics_port']}[/cyan]")

        # Start scheduler
        self.scheduler.start()
        self.stats['start_time'] = datetime.now()
        self.is_running = True

        # Get available pods
        pods = await self._get_available_pods()
        console.print(f"[green]Found {len(pods)} available pods[/green]")

        # Start traffic generation for each pod
        for i, pod_url in enumerate(pods):
            persona = self._select_persona(i)
            task = asyncio.create_task(self._generate_traffic(pod_url, persona))
            self.active_tasks.append(task)
            active_sessions.inc()

        console.print(f"[bold green]Traffic generation started with {len(self.active_tasks)} pods[/bold green]")

    async def _get_available_pods(self) -> List[str]:
        """Get list of available MCP pods from OpenShift"""
        # For local testing, use localhost
        if self.config.get('local_mode', False):
            return [f"http://localhost:{8080 + i}" for i in range(self.config.get('local_pods', 3))]

        # For OpenShift deployment
        base_url = f"https://{self.config['openshift']['route']}"

        # In production, would query OpenShift API for pod endpoints
        # For now, return configured endpoints
        num_pods = self.config['orchestrator'].get('num_pods', 10)
        return [f"{base_url}/mcp" for _ in range(num_pods)]

    def _select_persona(self, index: int) -> str:
        """Select a persona for a pod based on distribution"""
        personas = list(self.patterns.keys())
        if not personas:
            return 'default'

        # Use configured distribution or round-robin
        distribution = self.config.get('traffic', {}).get('persona_distribution', {})
        if distribution:
            weighted_personas = []
            for persona, weight in distribution.items():
                weighted_personas.extend([persona] * weight)
            return random.choice(weighted_personas) if weighted_personas else personas[index % len(personas)]

        return personas[index % len(personas)]

    async def _generate_traffic(self, pod_url: str, persona: str):
        """Generate traffic for a single pod"""
        pattern = self.patterns.get(persona, self.patterns.get('casual_browser', {}))

        while self.is_running:
            try:
                # Select URL based on pattern
                url = self._select_url(pattern)

                # Navigate to URL
                start_time = time.time()
                success = await self._navigate_to_url(pod_url, url)
                duration = time.time() - start_time

                # Update metrics
                self.stats['total_requests'] += 1
                request_counter.labels(status='success' if success else 'failure', persona=persona).inc()
                response_time.observe(duration)

                if success:
                    self.stats['successful_requests'] += 1

                    # Simulate human behavior
                    await self._simulate_human_behavior(pod_url, pattern)
                else:
                    self.stats['failed_requests'] += 1
                    error_counter.labels(error_type='navigation').inc()

                # Random delay between pages
                delay = random.uniform(
                    pattern.get('behavior', {}).get('min_delay', 5),
                    pattern.get('behavior', {}).get('max_delay', 30)
                )
                await asyncio.sleep(delay)

                # Occasionally rotate user agent
                if random.random() < 0.05:  # 5% chance
                    await self._rotate_user_agent(pod_url)

            except Exception as e:
                console.print(f"[red]Error in traffic generation: {e}[/red]")
                error_counter.labels(error_type='exception').inc()
                await asyncio.sleep(10)

    def _select_url(self, pattern: Dict) -> str:
        """Select a URL based on pattern frequency"""
        urls = pattern.get('urls', {})

        # Weight selection by frequency
        url_pool = []
        url_pool.extend(urls.get('frequent', []) * 10)
        url_pool.extend(urls.get('occasional', []) * 5)
        url_pool.extend(urls.get('rare', []))

        if not url_pool:
            # Fallback URLs
            url_pool = [
                'https://www.google.com',
                'https://www.github.com',
                'https://news.ycombinator.com'
            ]

        return random.choice(url_pool)

    async def _navigate_to_url(self, pod_url: str, target_url: str) -> bool:
        """Send navigation command to MCP pod"""
        if not self.session:
            return False

        payload = {
            "jsonrpc": "2.0",
            "method": "tools/call",
            "params": {
                "name": "puppeteer_navigate",
                "arguments": {
                    "url": target_url
                }
            },
            "id": random.randint(1, 10000)
        }

        try:
            async with self.session.post(pod_url, json=payload) as response:
                if response.status == 200:
                    result = await response.json()
                    return not result.get('error')
                return False
        except Exception as e:
            console.print(f"[yellow]Navigation failed: {e}[/yellow]")
            return False

    async def _simulate_human_behavior(self, pod_url: str, pattern: Dict):
        """Simulate human browsing behavior"""
        behavior = pattern.get('behavior', {})

        # Random scrolling
        if random.random() < behavior.get('scroll_probability', 0.7):
            await self._execute_script(pod_url, """
                window.scrollTo(0, Math.random() * document.body.scrollHeight);
            """)
            await asyncio.sleep(random.uniform(0.5, 2))

        # Random clicking (carefully)
        if random.random() < behavior.get('click_probability', 0.3):
            await self._execute_script(pod_url, """
                const links = document.querySelectorAll('a');
                if (links.length > 0) {
                    const randomLink = links[Math.floor(Math.random() * links.length)];
                    // Just hover, don't actually click to avoid navigation chaos
                    randomLink.scrollIntoView();
                }
            """)

    async def _execute_script(self, pod_url: str, script: str) -> bool:
        """Execute JavaScript in the browser"""
        if not self.session:
            return False

        payload = {
            "jsonrpc": "2.0",
            "method": "tools/call",
            "params": {
                "name": "puppeteer_evaluate",
                "arguments": {
                    "script": script
                }
            },
            "id": random.randint(1, 10000)
        }

        try:
            async with self.session.post(pod_url, json=payload) as response:
                return response.status == 200
        except:
            return False

    async def _rotate_user_agent(self, pod_url: str) -> bool:
        """Rotate the user agent for a pod"""
        if not self.session:
            return False

        payload = {
            "jsonrpc": "2.0",
            "method": "tools/call",
            "params": {
                "name": "puppeteer_rotate_user_agent",
                "arguments": {}
            },
            "id": random.randint(1, 10000)
        }

        try:
            async with self.session.post(pod_url, json=payload) as response:
                if response.status == 200:
                    console.print("[dim]User agent rotated[/dim]")
                    return True
                return False
        except:
            return False

    async def inject_red_team(self, duration: int = 300):
        """Inject red team activity for specified duration"""
        console.print(f"[bold red]Injecting red team activity for {duration} seconds[/bold red]")

        # Red team URLs (would be configured separately)
        red_team_urls = self.config.get('red_team', {}).get('targets', [
            'https://example.com/admin',
            'https://example.com/api/users',
            'https://example.com/config'
        ])

        end_time = datetime.now() + timedelta(seconds=duration)

        # Select subset of pods for red team
        pods = await self._get_available_pods()
        red_team_pods = random.sample(pods, min(5, len(pods)))

        while datetime.now() < end_time and self.is_running:
            for pod in red_team_pods:
                target = random.choice(red_team_urls)
                await self._navigate_to_url(pod, target)

                # Shorter delays for red team
                await asyncio.sleep(random.uniform(2, 10))

        console.print("[green]Red team injection complete[/green]")

    def get_status(self) -> Dict:
        """Get current orchestrator status"""
        if not self.stats['start_time']:
            return {'status': 'stopped'}

        runtime = (datetime.now() - self.stats['start_time']).total_seconds()

        return {
            'status': 'running' if self.is_running else 'stopped',
            'runtime_seconds': runtime,
            'total_requests': self.stats['total_requests'],
            'successful_requests': self.stats['successful_requests'],
            'failed_requests': self.stats['failed_requests'],
            'success_rate': self.stats['successful_requests'] / max(1, self.stats['total_requests']),
            'requests_per_second': self.stats['total_requests'] / max(1, runtime),
            'active_pods': len(self.active_tasks)
        }

    async def stop(self):
        """Stop the orchestrator"""
        console.print("[yellow]Stopping orchestrator...[/yellow]")
        self.is_running = False

        # Cancel all tasks
        for task in self.active_tasks:
            task.cancel()

        # Wait for tasks to complete
        await asyncio.gather(*self.active_tasks, return_exceptions=True)

        # Close session
        if self.session:
            await self.session.close()

        # Stop scheduler
        self.scheduler.shutdown()

        # Update metrics
        active_sessions.set(0)

        console.print("[green]Orchestrator stopped[/green]")

    def print_status_table(self):
        """Print a formatted status table"""
        status = self.get_status()

        table = Table(title="Traffic Orchestrator Status")
        table.add_column("Metric", style="cyan")
        table.add_column("Value", style="green")

        table.add_row("Status", status['status'])
        table.add_row("Runtime", f"{status.get('runtime_seconds', 0):.1f} seconds")
        table.add_row("Total Requests", str(status.get('total_requests', 0)))
        table.add_row("Successful", str(status.get('successful_requests', 0)))
        table.add_row("Failed", str(status.get('failed_requests', 0)))
        table.add_row("Success Rate", f"{status.get('success_rate', 0):.2%}")
        table.add_row("Requests/sec", f"{status.get('requests_per_second', 0):.2f}")
        table.add_row("Active Pods", str(status.get('active_pods', 0)))

        console.print(table)


@click.group()
def cli():
    """Cyber Game Traffic Orchestrator CLI"""
    pass


@cli.command()
@click.option('--config', default='config.yaml', help='Path to configuration file')
@click.option('--duration', default=0, help='Run duration in seconds (0 for unlimited)')
def start(config: str, duration: int):
    """Start traffic generation"""

    async def run():
        orchestrator = TrafficOrchestrator(config)

        try:
            await orchestrator.start()

            # Run status updates
            while orchestrator.is_running:
                orchestrator.print_status_table()

                if duration > 0 and orchestrator.stats['start_time']:
                    elapsed = (datetime.now() - orchestrator.stats['start_time']).total_seconds()
                    if elapsed >= duration:
                        break

                await asyncio.sleep(5)

        except KeyboardInterrupt:
            console.print("\n[yellow]Interrupted by user[/yellow]")
        finally:
            await orchestrator.stop()

    asyncio.run(run())


@cli.command()
@click.option('--config', default='config.yaml', help='Path to configuration file')
@click.option('--duration', default=300, help='Red team activity duration in seconds')
def redteam(config: str, duration: int):
    """Inject red team activity"""

    async def run():
        orchestrator = TrafficOrchestrator(config)

        try:
            await orchestrator.start()
            await orchestrator.inject_red_team(duration)
            await orchestrator.stop()
        except KeyboardInterrupt:
            console.print("\n[yellow]Interrupted by user[/yellow]")
            await orchestrator.stop()

    asyncio.run(run())


@cli.command()
@click.option('--config', default='config.yaml', help='Path to configuration file')
def monitor(config: str):
    """Monitor traffic generation (display only)"""

    async def run():
        orchestrator = TrafficOrchestrator(config)

        with Live(auto_refresh=True, refresh_per_second=1) as live:
            while True:
                try:
                    orchestrator.print_status_table()
                    await asyncio.sleep(1)
                except KeyboardInterrupt:
                    break

    asyncio.run(run())


if __name__ == '__main__':
    cli()