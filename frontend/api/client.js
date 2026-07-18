// Update this when deployed to GCP
export const BACKEND_URL = 'http://localhost:8080';

export const ingestDocument = async (documentId, category, textContent) => {
  const response = await fetch(`${BACKEND_URL}/ingest`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      document_id: documentId,
      category: category,
      text_content: textContent,
    }),
  });
  if (!response.ok) throw new Error('Failed to ingest document');
  return response.json();
};

export const generateQuiz = async (conceptQuery) => {
  const response = await fetch(`${BACKEND_URL}/quiz`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      concept_query: conceptQuery,
    }),
  });
  if (!response.ok) throw new Error('Failed to generate quiz');
  const data = await response.json();
  // Clean up the markdown JSON block that Gemini returns
  let rawJson = data.quiz_data;
  if (rawJson.startsWith('```json')) {
    rawJson = rawJson.replace('```json', '').replace('```', '').trim();
  }
  return JSON.parse(rawJson);
};
