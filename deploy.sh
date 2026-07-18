#!/bin/bash

# Configuration
PROJECT_ID="med-ai-rag-app-$(date +%s)"
REGION="us-central1"

echo "========================================="
echo "🚀 MedicineAI RAG Engine Deployment"
echo "========================================="

# Check if gcloud is in path, otherwise use the local installation
GCLOUD_CMD="gcloud"
if ! command -v gcloud &> /dev/null; then
    if [ -f "$PWD/google-cloud-sdk/bin/gcloud" ]; then
        GCLOUD_CMD="$PWD/google-cloud-sdk/bin/gcloud"
    else
        echo "❌ gcloud CLI not found. Please install Google Cloud SDK."
        exit 1
    fi
fi

# Ensure user is authenticated
echo "🔐 Checking authentication..."
$GCLOUD_CMD auth print-access-token &> /dev/null
if [ $? -ne 0 ]; then
    echo "You need to login to Google Cloud first:"
    $GCLOUD_CMD auth login
fi

echo "Please enter your Gemini API Key (from Google AI Studio):"
read -s GEMINI_API_KEY

echo "Do you want to create a new GCP project or use an existing one? (new/existing):"
read PROJECT_CHOICE

if [ "$PROJECT_CHOICE" = "new" ]; then
    echo "Creating new project: $PROJECT_ID..."
    $GCLOUD_CMD projects create $PROJECT_ID
else
    echo "Enter your existing Project ID:"
    read PROJECT_ID
fi

echo "📌 Setting active project to $PROJECT_ID..."
$GCLOUD_CMD config set project $PROJECT_ID

echo "⚙️ Enabling necessary GCP Services (Cloud Run, Firestore, Build)..."
$GCLOUD_CMD services enable run.googleapis.com \
                           firestore.googleapis.com \
                           cloudbuild.googleapis.com \
                           artifactregistry.googleapis.com

echo "🗄️ Initializing Firestore (Native Mode) for Vector Search..."
# Create firestore database
$GCLOUD_CMD alpha firestore databases create --location=$REGION || true

echo "📦 Deploying FastAPI backend to Cloud Run..."
cd backend
$GCLOUD_CMD run deploy med-ai-backend \
    --source . \
    --region $REGION \
    --allow-unauthenticated \
    --set-env-vars GEMINI_API_KEY="$GEMINI_API_KEY"

echo "🔍 Creating Vector Composite Index in Firestore..."
$GCLOUD_CMD firestore indexes composite create \
    --collection-group=medical_knowledge \
    --query-scope=COLLECTION \
    --field-config field-path=embedding,vector-config='{"dimension":"768", "flat": "{}"}'

echo "✅ Deployment Pipeline Complete!"
echo "Update your frontend/api/client.js with the provided Cloud Run URL to test end-to-end."
