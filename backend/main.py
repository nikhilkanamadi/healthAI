import os
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from google.cloud import firestore
from google.cloud.firestore_v1.vector import Vector
import google.generativeai as genai

app = FastAPI(title="MedicineAI RAG Engine")

# Enable CORS for cross-native (Web/Mobile) applications
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize GCP Clients
db = firestore.Client()
genai.configure(api_key=os.environ.get("GEMINI_API_KEY"))

class IngestRequest(BaseModel):
    document_id: str
    text_content: str
    category: str  # e.g., "DICOM_Epic_EHR_Mapping"

class QuizRequest(BaseModel):
    concept_query: str

def generate_text_embedding(text: str):
    """Generates a 768-dimension semantic vector using the text-embedding-004 model."""
    response = genai.embed_content(
        model="models/text-embedding-004",
        content=text,
        task_type="retrieval_document"
    )
    return response['embedding']

@app.get("/health")
def health_check():
    return {"status": "healthy", "service": "MedicineAI Engine"}

@app.post("/ingest")
async def ingest_document(req: IngestRequest):
    try:
        embedding_vector = generate_text_embedding(req.text_content)
        doc_ref = db.collection("medical_knowledge").document(req.document_id)
        
        doc_ref.set({
            "text": req.text_content,
            "category": req.category,
            "embedding": Vector(embedding_vector)
        })
        return {"status": "success", "message": f"Document '{req.document_id}' vector-indexed successfully."}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/quiz")
async def generate_rag_quiz(req: QuizRequest):
    try:
        query_vector = generate_text_embedding(req.concept_query)
        collection_ref = db.collection("medical_knowledge")
        
        # Serverless cosine nearest-neighbor calculation
        matched_docs = collection_ref.find_nearest(
            vector_field="embedding",
            query_vector=Vector(query_vector),
            distance_measure=firestore.Query.DistanceMeasure.COSINE,
            limit=3
        ).get()

        context_payload = "\n".join([doc.to_dict().get("text", "") for doc in matched_docs])
        if not context_payload:
            context_payload = "No specific context found. Rely on core medical informatics frameworks."

        model = genai.GenerativeModel("gemini-1.5-flash")
        prompt = f"""
        You are an expert Medicine AI Professor specializing in US healthcare data literacy.
        Create ONE hyper-realistic, high-yield US Medical Exam style multiple-choice practice question based ONLY on the context below.
        Focus heavily on relations between clinical structures like WSI, DICOM metadata fields, CT scan protocols, and EHR database architectures (Epic/Oracle Cerner).

        Context:
        {context_payload}

        Topic Target Requirement: {req.concept_query}

        Output STRICTLY as valid JSON using this identical structure:
        {{
          "question": "The clinical scenario description text goes here...",
          "options": ["Option A", "Option B", "Option C", "Option D"],
          "correct_answer": "The exact matching text of the correct option",
          "explanation": "A gamified, Duolingo-style encouraging breakdown explaining why the answer matches the data relationship pipeline."
        }}
        """
        
        response = model.generate_content(
            prompt, 
            generation_config={"response_mime_type": "application/json"}
        )
        return {"quiz_data": response.text}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
