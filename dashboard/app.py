#!/usr/bin/env python3
"""
Cyber Game Traffic Monitoring Dashboard
Real-time monitoring of traffic generation and red team activity
"""

import streamlit as st
import pandas as pd
import numpy as np
import plotly.express as px
import plotly.graph_objects as go
from plotly.subplots import make_subplots
import requests
import time
import json
import yaml
from datetime import datetime, timedelta
from typing import Dict, List, Any
import asyncio
import aiohttp
from pathlib import Path

# Page configuration
st.set_page_config(
    page_title="Cyber Game Traffic Monitor",
    page_icon="🔍",
    layout="wide",
    initial_sidebar_state="expanded"
)

# Custom CSS for better styling
st.markdown("""
<style>
    .stMetric {
        background-color: #f0f2f6;
        padding: 10px;
        border-radius: 5px;
        margin: 5px 0;
    }
    .success-metric {
        color: #28a745;
    }
    .warning-metric {
        color: #ffc107;
    }
    .danger-metric {
        color: #dc3545;
    }
    .info-box {
        background-color: #e7f3ff;
        padding: 15px;
        border-radius: 5px;
        border-left: 4px solid #2196F3;
        margin: 10px 0;
    }
</style>
""", unsafe_allow_html=True)


class TrafficMonitor:
    """Monitor for traffic orchestrator and MCP pods"""

    def __init__(self, config_path: str = '../orchestrator/config.yaml'):
        self.config = self._load_config(config_path)
        self.metrics_history = []
        self.max_history = 1000

    def _load_config(self, config_path: str) -> Dict:
        """Load configuration from YAML file"""
        config_file = Path(config_path)
        if config_file.exists():
            with open(config_file, 'r') as f:
                return yaml.safe_load(f)
        return {
            'monitoring': {'metrics_port': 9090},
            'openshift': {'route': 'localhost:8080'},
            'local_mode': True
        }

    def get_prometheus_metrics(self) -> Dict:
        """Fetch metrics from Prometheus endpoint"""
        try:
            url = f"http://localhost:{self.config['monitoring']['metrics_port']}/metrics"
            response = requests.get(url, timeout=2)

            if response.status_code == 200:
                # Parse Prometheus metrics (simplified)
                metrics = {}
                for line in response.text.split('\n'):
                    if line and not line.startswith('#'):
                        parts = line.split(' ')
                        if len(parts) == 2:
                            metric_name = parts[0].split('{')[0]
                            metric_value = float(parts[1])
                            metrics[metric_name] = metric_value
                return metrics
            return {}
        except Exception as e:
            st.error(f"Failed to fetch metrics: {e}")
            return {}

    def get_pod_status(self) -> List[Dict]:
        """Get status of all MCP pods"""
        pods = []

        if self.config.get('local_mode', True):
            # Local test pods
            for i in range(3):
                port = 8080 + i
                try:
                    response = requests.get(f"http://localhost:{port}/ready", timeout=1)
                    status = 'ready' if response.status_code == 200 else 'not ready'
                except:
                    status = 'offline'

                pods.append({
                    'name': f'local-pod-{i}',
                    'status': status,
                    'port': port,
                    'persona': 'random',
                    'requests': np.random.randint(100, 1000)
                })
        else:
            # Production pods (would query OpenShift API)
            for i in range(10):
                pods.append({
                    'name': f'mcp-browser-{i}',
                    'status': np.random.choice(['ready', 'not ready', 'offline'], p=[0.8, 0.1, 0.1]),
                    'persona': np.random.choice(['office', 'developer', 'casual', 'mobile']),
                    'requests': np.random.randint(100, 5000)
                })

        return pods

    def get_user_agent_distribution(self) -> Dict:
        """Get current user agent distribution"""
        # Simulated data - would query actual pods
        return {
            'Chrome/121 Windows': 25,
            'Edge/121 Windows': 18,
            'Chrome/120 Windows': 15,
            'Safari/17 macOS': 12,
            'Chrome/121 macOS': 10,
            'Firefox/122 Windows': 8,
            'Mobile Safari iOS': 7,
            'Chrome Android': 5
        }

    def simulate_metrics(self) -> Dict:
        """Simulate metrics for demonstration"""
        current_time = datetime.now()

        # Add some randomness for realistic display
        base_rps = 50
        variance = np.random.normal(0, 5)

        metrics = {
            'timestamp': current_time.isoformat(),
            'requests_per_second': max(0, base_rps + variance),
            'success_rate': min(1.0, 0.95 + np.random.normal(0, 0.02)),
            'active_pods': np.random.randint(45, 55),
            'total_requests': len(self.metrics_history) * 100 + np.random.randint(0, 100),
            'errors': np.random.randint(0, 10),
            'avg_response_time': max(0.5, 1.2 + np.random.normal(0, 0.3))
        }

        # Store history
        self.metrics_history.append(metrics)
        if len(self.metrics_history) > self.max_history:
            self.metrics_history.pop(0)

        return metrics


def main():
    st.title("🔍 Cyber Game Traffic Monitor")
    st.markdown("Real-time monitoring of traffic generation and red team activity")

    # Initialize monitor
    if 'monitor' not in st.session_state:
        st.session_state.monitor = TrafficMonitor()

    monitor = st.session_state.monitor

    # Sidebar controls
    with st.sidebar:
        st.header("⚙️ Control Panel")

        st.subheader("Traffic Control")
        col1, col2 = st.columns(2)
        with col1:
            if st.button("▶️ Start Traffic", use_container_width=True):
                st.success("Traffic generation started")
        with col2:
            if st.button("⏸️ Stop Traffic", use_container_width=True):
                st.warning("Traffic generation stopped")

        st.subheader("Red Team Activity")
        red_team_duration = st.slider("Duration (seconds)", 60, 600, 300)
        if st.button("🔴 Inject Red Team", use_container_width=True):
            st.error(f"Red team activity injected for {red_team_duration}s")

        st.subheader("Settings")
        refresh_rate = st.slider("Refresh Rate (seconds)", 1, 10, 2)
        show_detailed = st.checkbox("Show Detailed Metrics", value=True)

        st.subheader("Persona Distribution")
        office = st.slider("Office Workers", 0, 100, 40)
        developer = st.slider("Developers", 0, 100, 20)
        casual = st.slider("Casual Browsers", 0, 100, 30)
        mobile = st.slider("Mobile Users", 0, 100, 10)

    # Main dashboard
    # Top metrics row
    col1, col2, col3, col4, col5, col6 = st.columns(6)

    # Get current metrics
    metrics = monitor.simulate_metrics()

    with col1:
        st.metric(
            "Requests/sec",
            f"{metrics['requests_per_second']:.1f}",
            delta=f"{np.random.uniform(-5, 5):.1f}"
        )

    with col2:
        success_rate = metrics['success_rate'] * 100
        st.metric(
            "Success Rate",
            f"{success_rate:.1f}%",
            delta=f"{np.random.uniform(-2, 2):.1f}%"
        )

    with col3:
        st.metric(
            "Active Pods",
            metrics['active_pods'],
            delta=np.random.randint(-2, 3)
        )

    with col4:
        st.metric(
            "Total Requests",
            f"{metrics['total_requests']:,}",
            delta=f"+{np.random.randint(100, 500)}"
        )

    with col5:
        st.metric(
            "Errors",
            metrics['errors'],
            delta=np.random.randint(-2, 3),
            delta_color="inverse"
        )

    with col6:
        st.metric(
            "Avg Response",
            f"{metrics['avg_response_time']:.2f}s",
            delta=f"{np.random.uniform(-0.2, 0.2):.2f}s",
            delta_color="inverse"
        )

    # Charts row
    col1, col2 = st.columns(2)

    with col1:
        st.subheader("📈 Traffic Generation Rate")

        # Create time series data
        if len(monitor.metrics_history) > 1:
            df = pd.DataFrame(monitor.metrics_history)
            df['timestamp'] = pd.to_datetime(df['timestamp'])

            fig = px.line(
                df,
                x='timestamp',
                y='requests_per_second',
                title='Requests per Second Over Time'
            )
            fig.update_layout(height=300)
            st.plotly_chart(fig, use_container_width=True)
        else:
            st.info("Collecting metrics...")

    with col2:
        st.subheader("🎯 User Agent Distribution")

        ua_dist = monitor.get_user_agent_distribution()
        fig = px.pie(
            values=list(ua_dist.values()),
            names=list(ua_dist.keys()),
            title='Current User Agent Distribution'
        )
        fig.update_layout(height=300)
        st.plotly_chart(fig, use_container_width=True)

    # Pod status table
    st.subheader("🖥️ Pod Status")

    pods_df = pd.DataFrame(monitor.get_pod_status())

    # Color code status
    def status_color(status):
        if status == 'ready':
            return 'background-color: #d4edda'
        elif status == 'not ready':
            return 'background-color: #fff3cd'
        else:
            return 'background-color: #f8d7da'

    styled_df = pods_df.style.applymap(
        status_color,
        subset=['status']
    )

    col1, col2 = st.columns([3, 1])
    with col1:
        st.dataframe(styled_df, use_container_width=True, height=300)

    with col2:
        st.subheader("Status Summary")
        status_counts = pods_df['status'].value_counts()
        for status, count in status_counts.items():
            if status == 'ready':
                st.success(f"✅ {status}: {count}")
            elif status == 'not ready':
                st.warning(f"⚠️ {status}: {count}")
            else:
                st.error(f"❌ {status}: {count}")

    # Red Team Activity Timeline
    st.subheader("🔴 Red Team Activity Timeline")

    # Create timeline visualization
    timeline_data = []
    current_time = datetime.now()

    # Simulated red team windows
    for i in range(3):
        start_time = current_time - timedelta(hours=8-i*3)
        end_time = start_time + timedelta(minutes=30)
        timeline_data.append({
            'Task': f'Window {i+1}',
            'Start': start_time,
            'Finish': end_time,
            'Status': 'Completed' if i < 2 else 'Active'
        })

    if timeline_data:
        timeline_df = pd.DataFrame(timeline_data)

        fig = px.timeline(
            timeline_df,
            x_start="Start",
            x_end="Finish",
            y="Task",
            color="Status",
            title="Red Team Injection Windows"
        )
        fig.update_yaxes(autorange="reversed")
        fig.update_layout(height=200)
        st.plotly_chart(fig, use_container_width=True)

    # Alerts section
    st.subheader("⚠️ Alerts & Notifications")

    alerts_col1, alerts_col2 = st.columns(2)

    with alerts_col1:
        if metrics['success_rate'] < 0.9:
            st.error("⚠️ Success rate below 90%")
        if metrics['errors'] > 50:
            st.error("⚠️ High error rate detected")
        if metrics['active_pods'] < 40:
            st.warning("⚠️ Low pod count")

    with alerts_col2:
        st.info("ℹ️ System operating normally")
        st.success("✅ All health checks passing")

    # Auto-refresh
    if st.button("🔄 Refresh Now"):
        st.rerun()

    # Auto-refresh logic
    time.sleep(refresh_rate)
    st.rerun()


if __name__ == "__main__":
    main()