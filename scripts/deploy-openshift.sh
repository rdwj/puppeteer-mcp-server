#!/bin/bash

# OpenShift Deployment Script for MCP Puppeteer Server
# Usage: ./deploy-openshift.sh [dev|staging|prod]

set -e

ENVIRONMENT=${1:-dev}
NAMESPACE="cyber-game-traffic"

if [ "$ENVIRONMENT" == "dev" ]; then
    NAMESPACE="cyber-game-traffic-dev"
elif [ "$ENVIRONMENT" == "staging" ]; then
    NAMESPACE="cyber-game-traffic-staging"
fi

echo "========================================="
echo "Deploying MCP Puppeteer Server to OpenShift"
echo "Environment: $ENVIRONMENT"
echo "Namespace: $NAMESPACE"
echo "========================================="

# Check if logged into OpenShift
if ! oc whoami &> /dev/null; then
    echo "Error: Not logged into OpenShift. Please run 'oc login' first."
    exit 1
fi

# Create namespace if it doesn't exist
echo "Creating namespace if it doesn't exist..."
oc create namespace $NAMESPACE --dry-run=client -o yaml | oc apply -f -

# Switch to the namespace
echo "Switching to namespace $NAMESPACE..."
oc project $NAMESPACE

# Apply ImageStream and BuildConfig (only needed once per namespace)
if [ "$ENVIRONMENT" == "prod" ] || [ "$ENVIRONMENT" == "dev" ]; then
    echo "Creating ImageStream..."
    oc apply -f manifests/openshift/imagestream.yaml -n $NAMESPACE

    echo "Creating BuildConfig..."
    oc apply -f manifests/openshift/buildconfig.yaml -n $NAMESPACE

    # Start a build
    echo "Starting container build..."
    oc start-build mcp-puppeteer --follow -n $NAMESPACE || true
fi

# Apply Kustomize configuration
echo "Applying Kustomize configuration for $ENVIRONMENT..."
oc apply -k manifests/overlays/$ENVIRONMENT

# Wait for deployment to be ready
echo "Waiting for deployment to be ready..."
oc rollout status deployment/mcp-browser-pool -n $NAMESPACE --timeout=300s || \
oc rollout status deployment/dev-mcp-browser-pool -n $NAMESPACE --timeout=300s

# Get service information
echo "========================================="
echo "Deployment complete!"
echo ""
echo "Service endpoints:"
oc get svc -n $NAMESPACE | grep mcp-browser

echo ""
echo "Pods status:"
oc get pods -n $NAMESPACE | grep mcp-browser | head -5

echo ""
echo "To test the service:"
echo "1. Port-forward to a pod:"
echo "   oc port-forward -n $NAMESPACE svc/mcp-browser-service 8080:8080"
echo ""
echo "2. Test health endpoint:"
echo "   curl http://localhost:8080/health"
echo ""
echo "3. Test MCP endpoint:"
echo "   curl -X POST http://localhost:8080/mcp -H 'Content-Type: application/json' \\"
echo "     -d '{\"jsonrpc\":\"2.0\",\"method\":\"tools/list\",\"id\":1}'"
echo "========================================="