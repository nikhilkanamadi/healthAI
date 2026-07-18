import React, { useState } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, ActivityIndicator, Alert, ScrollView } from 'react-native';
import { ingestDocument, generateQuiz } from './api/client';

export default function App() {
  const [tab, setTab] = useState('quiz'); // 'quiz' or 'ingest'
  const [loading, setLoading] = useState(false);
  
  // Ingest State
  const [docId, setDocId] = useState('');
  const [category, setCategory] = useState('');
  const [textContent, setTextContent] = useState('');

  // Quiz State
  const [concept, setConcept] = useState('');
  const [quizData, setQuizData] = useState(null);
  const [selectedOption, setSelectedOption] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const handleIngest = async () => {
    if (!docId || !category || !textContent) return;
    setLoading(true);
    try {
      await ingestDocument(docId, category, textContent);
      alert('Document ingested successfully!');
      setDocId(''); setCategory(''); setTextContent('');
    } catch (err) {
      alert('Error ingesting document');
    }
    setLoading(false);
  };

  const handleQuiz = async () => {
    if (!concept) return;
    setLoading(true);
    setQuizData(null);
    setSelectedOption(null);
    setFeedback(null);
    try {
      const data = await generateQuiz(concept);
      setQuizData(data);
    } catch (err) {
      alert('Error generating quiz');
    }
    setLoading(false);
  };

  const handleAnswer = (option) => {
    setSelectedOption(option);
    if (option === quizData.correct_answer) {
      setFeedback('🎉 Correct! ' + quizData.explanation);
    } else {
      setFeedback('❌ Incorrect. ' + quizData.explanation);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.header}>🧬 MedicineAI RAG Engine</Text>
      
      <View style={styles.tabs}>
        <TouchableOpacity style={[styles.tab, tab === 'quiz' && styles.activeTab]} onPress={() => setTab('quiz')}>
          <Text style={styles.tabText}>Practice</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, tab === 'ingest' && styles.activeTab]} onPress={() => setTab('ingest')}>
          <Text style={styles.tabText}>Ingest Data</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {tab === 'ingest' ? (
          <View style={styles.card}>
            <Text style={styles.title}>Add Knowledge</Text>
            <TextInput style={styles.input} placeholder="Document ID (e.g. doc_001)" value={docId} onChangeText={setDocId} />
            <TextInput style={styles.input} placeholder="Category (e.g. DICOM)" value={category} onChangeText={setCategory} />
            <TextInput style={[styles.input, styles.textArea]} placeholder="Text Content..." multiline value={textContent} onChangeText={setTextContent} />
            <TouchableOpacity style={styles.button} onPress={handleIngest} disabled={loading}>
              <Text style={styles.buttonText}>{loading ? 'Ingesting...' : 'Ingest to Vector DB'}</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.card}>
            <Text style={styles.title}>Generate Quiz</Text>
            <TextInput style={styles.input} placeholder="Topic (e.g. Epic EHR Mapping)" value={concept} onChangeText={setConcept} />
            <TouchableOpacity style={styles.button} onPress={handleQuiz} disabled={loading}>
              <Text style={styles.buttonText}>{loading ? 'Generating...' : 'Start Practice'}</Text>
            </TouchableOpacity>

            {loading && <ActivityIndicator style={{marginTop: 20}} size="large" color="#58cc02" />}

            {quizData && !loading && (
              <View style={styles.quizContainer}>
                <Text style={styles.question}>{quizData.question}</Text>
                {quizData.options.map((option, index) => (
                  <TouchableOpacity 
                    key={index} 
                    style={[
                      styles.optionButton,
                      selectedOption === option && (option === quizData.correct_answer ? styles.correctOption : styles.incorrectOption)
                    ]}
                    onPress={() => handleAnswer(option)}
                    disabled={!!selectedOption}
                  >
                    <Text style={styles.optionText}>{option}</Text>
                  </TouchableOpacity>
                ))}
                {feedback && <Text style={styles.feedback}>{feedback}</Text>}
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f7f7f7',
    paddingTop: 50,
  },
  header: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#333',
    marginBottom: 20,
  },
  tabs: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 20,
  },
  tab: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTab: {
    borderBottomColor: '#58cc02', // Duolingo green
  },
  tabText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  content: {
    padding: 20,
  },
  card: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 15,
  },
  input: {
    borderWidth: 1,
    borderColor: '#e5e5e5',
    padding: 12,
    borderRadius: 8,
    marginBottom: 15,
    fontSize: 16,
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  button: {
    backgroundColor: '#58cc02',
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  quizContainer: {
    marginTop: 20,
  },
  question: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 20,
  },
  optionButton: {
    borderWidth: 2,
    borderColor: '#e5e5e5',
    padding: 15,
    borderRadius: 12,
    marginBottom: 10,
  },
  optionText: {
    fontSize: 16,
  },
  correctOption: {
    borderColor: '#58cc02',
    backgroundColor: '#d7ffb8',
  },
  incorrectOption: {
    borderColor: '#ff4b4b',
    backgroundColor: '#ffdbdb',
  },
  feedback: {
    marginTop: 15,
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    lineHeight: 22,
  }
});
