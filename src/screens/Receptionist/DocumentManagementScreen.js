import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  Modal,
  Linking,
  Dimensions,
  StyleSheet
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ReceptionistLayout from './ReceptionistLayout';
import { api } from '../../services/api';

// Try importing DocumentPicker; if not available, mock it.
let DocumentPicker;
try {
  DocumentPicker = require('expo-document-picker');
} catch (e) {
  DocumentPicker = null;
}

const { width } = Dimensions.get('window');

const DocumentManagementScreen = () => {
  const [loading, setLoading] = useState(true);
  const [patients, setPatients] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showPatientModal, setShowPatientModal] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState([]);
  
  const [documentType, setDocumentType] = useState('MEDICAL_REPORT');
  const [category, setCategory] = useState('');
  const [uploadedBy, setUploadedBy] = useState('Receptionist');
  const [showViewAllModal, setShowViewAllModal] = useState(false);

  useEffect(() => {
    loadPatientsData();
  }, []);

  useEffect(() => {
    if (searchTerm.trim()) {
      const handler = setTimeout(() => {
        searchPatients(searchTerm);
      }, 500);
      return () => clearTimeout(handler);
    } else if (searchTerm === '') {
      loadPatientsData();
    }
  }, [searchTerm]);

  const searchPatients = async (query) => {
    try {
      const data = await api.searchPatients(query);
      const rawPatients = data?.patients || data || [];
      const mapped = await Promise.all(rawPatients.map(async (p) => {
        const pid = p.patient_id || p.id || p._id;
        let docs = p.documents || [];
        try {
          const docData = await api.getPatientDocuments(pid);
          if (docData) docs = docData;
        } catch (e) {}
        return {
          ...p,
          id: pid,
          name: p.name || p.patient_name || 'Unknown',
          age: p.age || 'N/A',
          gender: p.gender || 'N/A',
          phone: p.phone || 'N/A',
          lastVisit: p.last_visit || p.lastVisit || 'N/A',
          documents: docs
        };
      }));
      setPatients(mapped);
    } catch (error) {
      console.error('Search error:', error);
    }
  };

  const loadPatientsData = async () => {
    setLoading(true);
    try {
      // Use an empty search or general fetch endpoint if available
      const data = await api.searchPatients('');
      const rawPatients = data?.patients || data || [];
      const mapped = await Promise.all(rawPatients.map(async (p) => {
        const pid = p.patient_id || p.id || p._id;
        let docs = p.documents || [];
        try {
          const docData = await api.getPatientDocuments(pid);
          if (docData) docs = docData;
        } catch (e) {}
        return {
          ...p,
          id: pid,
          name: p.name || p.patient_name || 'Unknown',
          age: p.age || 'N/A',
          gender: p.gender || 'N/A',
          phone: p.phone || 'N/A',
          lastVisit: p.last_visit || p.lastVisit || 'N/A',
          documents: docs
        };
      }));
      setPatients(mapped);
    } catch (error) {
      console.error('Error loading patients:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchPatientDocuments = async (patientId) => {
    try {
      const docs = await api.getPatientDocuments(patientId);
      if (docs) {
        setPatients(prev => prev.map(p => p.id === patientId ? { ...p, documents: docs } : p));
        if (selectedPatient && selectedPatient.id === patientId) {
          setSelectedPatient(prev => ({ ...prev, documents: docs }));
        }
      }
    } catch(err) {
      console.error("Error fetching patient documents:", err);
    }
  };

  const handleFileSelect = async () => {
    if (DocumentPicker) {
      try {
        const result = await DocumentPicker.getDocumentAsync({
          multiple: true,
          copyToCacheDirectory: true,
        });
        if (!result.canceled && result.assets) {
          const newFiles = result.assets.map(asset => ({
            id: Date.now() + Math.random(),
            file: asset,
            name: asset.name,
            size: (asset.size / (1024 * 1024)).toFixed(2) + ' MB',
            type: asset.mimeType?.split('/')[1]?.toUpperCase() || 'FILE',
          }));
          setUploadedFiles([...uploadedFiles, ...newFiles]);
        }
      } catch (err) {
        Alert.alert("Error", "Failed to pick document");
      }
    } else {
      // Mock for environments without DocumentPicker
      setUploadedFiles([...uploadedFiles, {
        id: Date.now(),
        file: { uri: 'mock_uri', name: 'mock_document.pdf', type: 'application/pdf' },
        name: 'mock_document.pdf',
        size: '1.2 MB',
        type: 'PDF'
      }]);
    }
  };

  const handleRemoveFile = (id) => {
    setUploadedFiles(uploadedFiles.filter(file => file.id !== id));
  };

  const handleUpload = async () => {
    if (!selectedPatient || uploadedFiles.length === 0 || !documentType || !category || !uploadedBy) {
      Alert.alert('Validation Error', 'Please select patient, document type, category, uploader, and add files.');
      return;
    }

    try {
      const formData = new FormData();
      formData.append('patient_id', selectedPatient.id);
      formData.append('document_type', documentType);
      formData.append('category', category);
      formData.append('uploaded_by', uploadedBy);
      
      uploadedFiles.forEach((f, index) => {
        formData.append('files', {
          uri: f.file.uri,
          type: f.file.mimeType || 'application/octet-stream',
          name: f.name || `document_${index}`
        });
      });

      await api.uploadPatientDocument(formData);
      await fetchPatientDocuments(selectedPatient.id);

      setShowUploadModal(false);
      setUploadedFiles([]);
      setDocumentType('MEDICAL_REPORT');
      setCategory('');
      Alert.alert('Success', 'Documents uploaded successfully!');
    } catch (err) {
      console.error("Upload Error:", err);
      Alert.alert("Error", err.message || "Failed to upload documents");
    }
  };

  const handleDownload = (doc) => {
    if (doc.file_url) {
      Linking.openURL(doc.file_url);
    } else {
      Alert.alert('Simulation', `Downloading ${doc.name}`);
    }
  };

  const documentCategories = [
    { value: 'MEDICAL_REPORT', label: 'Medical Report' },
    { value: 'LAB_RESULT', label: 'Lab Result' },
    { value: 'PRESCRIPTION', label: 'Prescription' },
    { value: 'INSURANCE_CARD', label: 'Insurance Card' },
    { value: 'ID_PROOF', label: 'ID Proof' },
    { value: 'DISCHARGE_SUMMARY', label: 'Discharge Summary' }
  ];

  const getFileIcon = (fileType) => {
    const type = fileType?.toLowerCase() || '';
    if (type.includes('pdf')) return "document-text";
    if (type.includes('image') || type.includes('jpg') || type.includes('png')) return "image";
    return "document";
  };

  const getCategoryColor = (cat) => {
    const categories = {
      'Registration': 'bg-blue-100 text-blue-800',
      'Medical History': 'bg-purple-100 text-purple-800',
      'Consultation': 'bg-green-100 text-green-800',
      'Uploaded': 'bg-yellow-100 text-yellow-800'
    };
    return categories[cat] || 'bg-gray-100 text-gray-800';
  };

  const filteredPatients = patients.filter(patient =>
    patient.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    patient.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const PatientCard = ({ patient }) => {
    const [activeTab, setActiveTab] = useState('all');

    const getDocumentsByType = (documents, type) => {
      if (type === 'all') return documents;
      if (type === 'medical') return documents.filter(d =>
        ['MEDICAL_REPORT', 'PRESCRIPTION', 'DISCHARGE_SUMMARY'].includes(d.type || d.document_type)
      );
      if (type === 'reports') return documents.filter(d =>
        ['LAB_RESULT'].includes(d.type || d.document_type)
      );
      if (type === 'other') return documents.filter(d =>
        ['ID_PROOF', 'INSURANCE_CARD'].includes(d.type || d.document_type)
      );
      return documents;
    };

    const filteredDocs = getDocumentsByType(patient.documents || [], activeTab);

    return (
      <View className="bg-white rounded-2xl shadow-sm border border-slate-100 mb-6 overflow-hidden">
        {/* Patient Header */}
        <View className="bg-blue-50/50 p-4 border-b border-blue-100 flex-row justify-between items-start">
          <View className="flex-1">
            <View className="flex-row items-center mb-2">
              <Text className="font-bold text-lg text-slate-800 flex-1" numberOfLines={1}>{patient.name}</Text>
              <View className="bg-blue-100 px-2 py-1 rounded-full ml-2">
                <Text className="text-xs text-blue-800 font-bold">{patient.documents?.length || 0} docs</Text>
              </View>
            </View>
            <View className="flex-row flex-wrap">
              <View className="flex-row items-center w-1/2 mb-1">
                <Ionicons name="id-card-outline" size={14} color="#64748b" className="mr-1" />
                <Text className="text-xs text-slate-600 ml-1">{patient.id}</Text>
              </View>
              <View className="flex-row items-center w-1/2 mb-1">
                <Ionicons name="person-outline" size={14} color="#64748b" className="mr-1" />
                <Text className="text-xs text-slate-600 ml-1">{patient.age}y, {patient.gender}</Text>
              </View>
              <View className="flex-row items-center w-1/2">
                <Ionicons name="call-outline" size={14} color="#64748b" className="mr-1" />
                <Text className="text-xs text-slate-600 ml-1" numberOfLines={1}>{patient.phone}</Text>
              </View>
              <View className="flex-row items-center w-1/2">
                <Ionicons name="calendar-outline" size={14} color="#64748b" className="mr-1" />
                <Text className="text-xs text-slate-600 ml-1">Last: {patient.lastVisit}</Text>
              </View>
            </View>
          </View>
          <TouchableOpacity
            onPress={() => {
              setSelectedPatient(patient);
              setShowUploadModal(true);
            }}
            className="bg-white p-2 rounded-full shadow-sm border border-slate-100 ml-2"
          >
            <Ionicons name="add" size={24} color="#2563eb" />
          </TouchableOpacity>
        </View>

        {/* Document Categories Tabs */}
        <View className="flex-row border-b border-slate-100">
          {['all', 'medical', 'reports', 'other'].map(tab => (
            <TouchableOpacity
              key={tab}
              onPress={() => setActiveTab(tab)}
              className={`flex-1 py-3 items-center ${activeTab === tab ? 'border-b-2 border-blue-500' : ''}`}
            >
              <Text className={`text-xs font-bold uppercase tracking-wider ${activeTab === tab ? 'text-blue-600' : 'text-slate-400'}`}>
                {tab}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Documents List */}
        <View className="p-4 min-h-[150px]">
          {filteredDocs.length === 0 ? (
            <View className="flex-1 items-center justify-center py-6">
              <Ionicons name="document-text-outline" size={40} color="#cbd5e1" />
              <Text className="text-slate-400 text-sm mt-2 font-medium">No documents found</Text>
            </View>
          ) : (
            <View className="space-y-3">
              {filteredDocs.slice(0, 3).map(doc => (
                <View key={doc.id || Math.random()} className="flex-row items-center bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <View className="bg-white p-2 rounded-lg shadow-sm mr-3">
                    <Ionicons name={getFileIcon(doc.fileType)} size={20} color="#3b82f6" />
                  </View>
                  <View className="flex-1">
                    <Text className="font-bold text-sm text-slate-700" numberOfLines={1}>{doc.name}</Text>
                    <View className="flex-row items-center mt-1">
                      <Text className="text-[10px] bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-bold mr-2 overflow-hidden" numberOfLines={1}>
                        {doc.type || doc.document_type || 'Document'}
                      </Text>
                      <Text className="text-[10px] text-slate-500">{doc.size || 'Unknown size'}</Text>
                    </View>
                  </View>
                  <View className="flex-row gap-2 ml-2">
                    <TouchableOpacity onPress={() => handleDownload(doc)} className="bg-white p-1.5 rounded-full shadow-sm">
                      <Ionicons name="download-outline" size={16} color="#10b981" />
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>

        {(patient.documents?.length || 0) > 3 && (
          <TouchableOpacity
            onPress={() => {
              setSelectedPatient(patient);
              setShowViewAllModal(true);
            }}
            className="bg-slate-50 py-3 border-t border-slate-100 items-center"
          >
            <Text className="text-blue-600 font-bold text-sm">View all {patient.documents.length} documents</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  return (
    <ReceptionistLayout>
      <ScrollView className="flex-1 bg-slate-50" showsVerticalScrollIndicator={false}>
        <View className="p-4 pb-20">
          
          <View className="flex-row justify-between items-center mb-6">
            <View>
              <Text className="text-2xl font-black text-slate-800">Document Management</Text>
              <Text className="text-sm text-slate-500 font-medium mt-1">Manage patient medical records</Text>
            </View>
            <TouchableOpacity
              onPress={() => setShowPatientModal(true)}
              className="bg-blue-600 h-12 w-12 rounded-full items-center justify-center shadow-lg shadow-blue-200"
            >
              <Ionicons name="cloud-upload" size={20} color="white" />
            </TouchableOpacity>
          </View>

          {/* Search Bar */}
          <View className="bg-white rounded-2xl shadow-sm border border-slate-100 flex-row items-center px-4 py-3 mb-6">
            <Ionicons name="search" size={20} color="#94a3b8" />
            <TextInput
              className="flex-1 ml-3 text-base text-slate-800 font-medium"
              placeholder="Search patients by name or ID..."
              placeholderTextColor="#94a3b8"
              value={searchTerm}
              onChangeText={setSearchTerm}
            />
            {searchTerm.length > 0 && (
              <TouchableOpacity onPress={() => setSearchTerm('')}>
                <Ionicons name="close-circle" size={20} color="#cbd5e1" />
              </TouchableOpacity>
            )}
          </View>

          {/* Statistics */}
          <View className="flex-row flex-wrap justify-between mb-6">
            <View className="w-[48%] bg-white rounded-2xl shadow-sm border border-slate-100 p-4 mb-4">
              <View className="flex-row items-center">
                <View className="p-3 bg-blue-50 rounded-xl mr-3">
                  <Ionicons name="people" size={24} color="#2563eb" />
                </View>
                <View>
                  <Text className="text-slate-500 text-[10px] font-bold uppercase tracking-wider">Patients</Text>
                  <Text className="text-xl font-black text-blue-600 mt-0.5">{patients.length}</Text>
                </View>
              </View>
            </View>

            <View className="w-[48%] bg-white rounded-2xl shadow-sm border border-slate-100 p-4 mb-4">
              <View className="flex-row items-center">
                <View className="p-3 bg-emerald-50 rounded-xl mr-3">
                  <Ionicons name="document-text" size={24} color="#10b981" />
                </View>
                <View>
                  <Text className="text-slate-500 text-[10px] font-bold uppercase tracking-wider">Documents</Text>
                  <Text className="text-xl font-black text-emerald-600 mt-0.5">
                    {patients.reduce((sum, patient) => sum + (patient.documents?.length || 0), 0)}
                  </Text>
                </View>
              </View>
            </View>

            <View className="w-[48%] bg-white rounded-2xl shadow-sm border border-slate-100 p-4">
              <View className="flex-row items-center">
                <View className="p-3 bg-purple-50 rounded-xl mr-3">
                  <Ionicons name="flask" size={24} color="#9333ea" />
                </View>
                <View>
                  <Text className="text-slate-500 text-[10px] font-bold uppercase tracking-wider">Reports</Text>
                  <Text className="text-xl font-black text-purple-600 mt-0.5">
                    {patients.reduce((sum, patient) =>
                      sum + (patient.documents?.filter(d => (d.type || d.document_type || '').toUpperCase().includes('REPORT') || (d.type || d.document_type || '') === 'LAB_RESULT')?.length || 0), 0
                    )}
                  </Text>
                </View>
              </View>
            </View>

            <View className="w-[48%] bg-white rounded-2xl shadow-sm border border-slate-100 p-4">
              <View className="flex-row items-center">
                <View className="p-3 bg-amber-50 rounded-xl mr-3">
                  <Ionicons name="id-card" size={24} color="#d97706" />
                </View>
                <View>
                  <Text className="text-slate-500 text-[10px] font-bold uppercase tracking-wider">ID Proofs</Text>
                  <Text className="text-xl font-black text-amber-600 mt-0.5">
                    {patients.reduce((sum, patient) =>
                      sum + (patient.documents?.filter(d => (d.type || d.document_type || '').toUpperCase() === 'ID PROOF' || (d.type || d.document_type || '') === 'ID_PROOF')?.length || 0), 0
                    )}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {loading ? (
            <View className="py-12 items-center">
              <ActivityIndicator size="large" color="#2563eb" />
              <Text className="text-slate-400 mt-4 font-medium">Loading patients...</Text>
            </View>
          ) : filteredPatients.length === 0 ? (
            <View className="bg-white rounded-3xl shadow-sm border border-slate-100 p-8 items-center mt-4">
              <View className="w-20 h-20 bg-slate-50 rounded-full items-center justify-center mb-4">
                <Ionicons name="people" size={40} color="#cbd5e1" />
              </View>
              <Text className="text-lg font-bold text-slate-700">No patients found</Text>
              <Text className="text-slate-400 text-center mt-2">Try adjusting your search criteria</Text>
            </View>
          ) : (
            filteredPatients.map(patient => (
              <PatientCard key={patient.id} patient={patient} />
            ))
          )}

        </View>
      </ScrollView>

      {/* Select Patient Modal */}
      <Modal visible={showPatientModal} animationType="slide" transparent={true}>
        <View className="flex-1 bg-black/50 justify-end">
          <View className="bg-slate-50 rounded-t-3xl h-[80%] overflow-hidden">
            <View className="bg-white px-5 py-4 border-b border-slate-100 flex-row justify-between items-center">
              <Text className="text-lg font-black text-slate-800">Select Patient for Upload</Text>
              <TouchableOpacity onPress={() => setShowPatientModal(false)} className="bg-slate-100 p-2 rounded-full">
                <Ionicons name="close" size={20} color="#64748b" />
              </TouchableOpacity>
            </View>
            <ScrollView className="p-4">
              {filteredPatients.map(patient => (
                <TouchableOpacity
                  key={patient.id}
                  className="bg-white rounded-2xl p-4 mb-3 border border-slate-100 flex-row items-center shadow-sm"
                  onPress={() => {
                    setSelectedPatient(patient);
                    setShowPatientModal(false);
                    setShowUploadModal(true);
                  }}
                >
                  <View className="w-12 h-12 bg-blue-50 rounded-full items-center justify-center mr-4">
                    <Ionicons name="person" size={20} color="#2563eb" />
                  </View>
                  <View className="flex-1">
                    <Text className="font-bold text-slate-800 text-base">{patient.name}</Text>
                    <Text className="text-xs text-slate-500 mt-1">ID: {patient.id} • {patient.documents?.length || 0} docs</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color="#cbd5e1" />
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Upload Modal */}
      <Modal visible={showUploadModal} animationType="slide" transparent={true}>
        <View className="flex-1 bg-black/50 justify-end">
          <View className="bg-white rounded-t-3xl h-[90%] overflow-hidden">
            <View className="px-5 py-4 border-b border-slate-100 flex-row justify-between items-center bg-white shadow-sm z-10">
              <Text className="text-lg font-black text-slate-800">Upload Document</Text>
              <TouchableOpacity onPress={() => {
                setShowUploadModal(false);
                setUploadedFiles([]);
              }} className="bg-slate-100 p-2 rounded-full">
                <Ionicons name="close" size={20} color="#64748b" />
              </TouchableOpacity>
            </View>
            
            <ScrollView className="p-5 flex-1 bg-slate-50" showsVerticalScrollIndicator={false}>
              {selectedPatient && (
                <View className="bg-blue-50/50 border border-blue-100 rounded-2xl p-4 mb-6 flex-row items-center">
                  <View className="w-10 h-10 bg-white rounded-full items-center justify-center mr-3 shadow-sm">
                    <Ionicons name="person" size={18} color="#2563eb" />
                  </View>
                  <View>
                    <Text className="text-xs text-blue-600 font-bold uppercase tracking-wider mb-0.5">Uploading for</Text>
                    <Text className="font-black text-slate-800">{selectedPatient.name}</Text>
                  </View>
                </View>
              )}

              <View className="space-y-5">
                <View>
                  <Text className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 ml-1">Category (Title)</Text>
                  <TextInput
                    className="bg-white border border-slate-200 rounded-xl px-4 py-3.5 text-slate-800 font-medium"
                    placeholder="e.g. Blood Test Results"
                    value={category}
                    onChangeText={setCategory}
                  />
                </View>
                
                <View>
                  <Text className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 ml-1">Uploaded By</Text>
                  <TextInput
                    className="bg-white border border-slate-200 rounded-xl px-4 py-3.5 text-slate-800 font-medium"
                    value={uploadedBy}
                    onChangeText={setUploadedBy}
                  />
                </View>

                <View>
                  <Text className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 ml-1">Select Files</Text>
                  <TouchableOpacity
                    onPress={handleFileSelect}
                    className="border-2 border-dashed border-blue-200 bg-blue-50/30 rounded-2xl p-8 items-center mb-2"
                  >
                    <View className="w-16 h-16 bg-white rounded-full items-center justify-center mb-4 shadow-sm">
                      <Ionicons name="cloud-upload" size={28} color="#3b82f6" />
                    </View>
                    <Text className="text-base font-bold text-blue-700 mb-1">Tap to browse files</Text>
                    <Text className="text-xs text-blue-500/70 font-medium text-center">Supports PDF, JPG, PNG</Text>
                  </TouchableOpacity>
                </View>

                {uploadedFiles.length > 0 && (
                  <View className="bg-white rounded-2xl border border-slate-200 overflow-hidden mb-6">
                    <View className="bg-slate-50 px-4 py-2 border-b border-slate-200 flex-row justify-between items-center">
                      <Text className="text-xs font-bold text-slate-600 uppercase">Selected Files ({uploadedFiles.length})</Text>
                      <TouchableOpacity onPress={() => setUploadedFiles([])}>
                        <Text className="text-xs font-bold text-red-500">Clear</Text>
                      </TouchableOpacity>
                    </View>
                    <View className="p-2">
                      {uploadedFiles.map(file => (
                        <View key={file.id} className="flex-row items-center justify-between p-3 border-b border-slate-50 last:border-0">
                          <View className="flex-row items-center flex-1 pr-4">
                            <Ionicons name="document-text" size={20} color="#94a3b8" />
                            <View className="ml-3 flex-1">
                              <Text className="text-sm font-semibold text-slate-700" numberOfLines={1}>{file.name}</Text>
                              <Text className="text-[10px] text-slate-400 mt-0.5">{file.size}</Text>
                            </View>
                          </View>
                          <TouchableOpacity onPress={() => handleRemoveFile(file.id)} className="p-2 bg-red-50 rounded-full">
                            <Ionicons name="trash" size={16} color="#ef4444" />
                          </TouchableOpacity>
                        </View>
                      ))}
                    </View>
                  </View>
                )}
              </View>
              <View className="h-20" />
            </ScrollView>
            
            <View className="p-4 bg-white border-t border-slate-100 pb-8">
              <TouchableOpacity
                onPress={handleUpload}
                disabled={uploadedFiles.length === 0 || !category}
                className={`flex-row justify-center items-center py-4 rounded-2xl shadow-lg ${uploadedFiles.length === 0 || !category ? 'bg-slate-300 shadow-none' : 'bg-blue-600 shadow-blue-200'}`}
              >
                <Ionicons name="cloud-upload" size={20} color="white" />
                <Text className="text-white font-black ml-2 text-base">Upload Documents</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* View All Documents Modal */}
      <Modal visible={showViewAllModal} animationType="slide" transparent={true}>
        <View className="flex-1 bg-black/50 justify-end">
          <View className="bg-slate-50 rounded-t-3xl h-[85%] overflow-hidden">
            <View className="bg-white px-5 py-4 border-b border-slate-100 flex-row justify-between items-center shadow-sm z-10">
              <Text className="text-lg font-black text-slate-800" numberOfLines={1}>All Documents</Text>
              <TouchableOpacity onPress={() => setShowViewAllModal(false)} className="bg-slate-100 p-2 rounded-full">
                <Ionicons name="close" size={20} color="#64748b" />
              </TouchableOpacity>
            </View>
            <ScrollView className="p-4">
              {selectedPatient?.documents?.map(doc => (
                <View key={doc.id || Math.random()} className="bg-white rounded-2xl p-4 mb-3 border border-slate-100 flex-row items-center shadow-sm">
                  <View className="bg-blue-50 p-3 rounded-xl mr-4">
                    <Ionicons name={getFileIcon(doc.fileType)} size={24} color="#3b82f6" />
                  </View>
                  <View className="flex-1">
                    <Text className="font-bold text-slate-800" numberOfLines={1}>{doc.name}</Text>
                    <View className="flex-row items-center mt-1.5 flex-wrap">
                      <Text className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-bold mr-2 mb-1">
                        {doc.type || doc.document_type || 'Doc'}
                      </Text>
                      {doc.uploadedDate && (
                        <Text className="text-[10px] text-slate-400 mb-1">{doc.uploadedDate}</Text>
                      )}
                    </View>
                  </View>
                  <TouchableOpacity onPress={() => handleDownload(doc)} className="bg-emerald-50 p-2.5 rounded-full shadow-sm ml-2">
                    <Ionicons name="download" size={20} color="#10b981" />
                  </TouchableOpacity>
                </View>
              ))}
              {(!selectedPatient?.documents || selectedPatient.documents.length === 0) && (
                <View className="items-center justify-center py-12">
                  <Ionicons name="document-text-outline" size={48} color="#cbd5e1" />
                  <Text className="text-slate-400 mt-4 font-medium">No documents found</Text>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

    </ReceptionistLayout>
  );
};

export default DocumentManagementScreen;
