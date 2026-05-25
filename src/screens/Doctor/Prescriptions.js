import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Modal,
  Alert,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import DoctorLayout from "./DoctorLayout";
import {
  getDoctorPrescriptions,
  createPrescription,
  searchMedicines,
  downloadPrescriptionPDF,
  getPrescriptionDetails
} from '../../services/doctorApi';

// Custom Simple Data Table for React Native
const DataTable = ({ columns, data, handleView, handleDownload }) => {
  return (
    <View className="bg-white rounded-xl shadow-sm border border-gray-100 mb-6 overflow-hidden">
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View>
          {/* Table Header */}
          <View className="flex-row bg-gray-50 border-b border-gray-200 py-3 px-4">
            {columns.map((col, idx) => (
              <Text key={idx} className={`font-bold text-gray-700 text-sm ${col.width || 'w-32'}`}>
                {col.title}
              </Text>
            ))}
          </View>
          
          {/* Table Body */}
          {data.length === 0 ? (
            <View className="py-8 items-center justify-center w-[800px]">
              <Text className="text-gray-500">No data available</Text>
            </View>
          ) : (
            data.map((row, rowIndex) => (
              <View key={rowIndex} className="flex-row border-b border-gray-100 py-3 px-4 items-center hover:bg-gray-50">
                {columns.map((col, colIndex) => (
                  <View key={colIndex} className={`${col.width || 'w-32'} pr-2 justify-center`}>
                    {col.render ? (
                      col.render(row[col.key], row)
                    ) : (
                      <Text className="text-sm text-gray-800" numberOfLines={2}>
                        {row[col.key] || '-'}
                      </Text>
                    )}
                  </View>
                ))}
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
};

const PrescriptionsContent = () => {
  const [loading, setLoading] = useState(true);
  const [prescriptions, setPrescriptions] = useState([]);
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [selectedPrescription, setSelectedPrescription] = useState(null);
  const [medicineSearchResults, setMedicineSearchResults] = useState([]);
  const [searchingMedicines, setSearchingMedicines] = useState(false);
  const [medicineSearchQuery, setMedicineSearchQuery] = useState('');
  const [patients, setPatients] = useState([]);

  const [newPrescription, setNewPrescription] = useState({
    patient_ref: '',
    diagnosis: '',
    symptoms: '',
    medicines: [{
      medicine_name: '',
      medicine_id: '',
      quantity: '1',
      dosage_text: '',
      frequency: '',
      timing: { morning: false, afternoon: false, night: false, times: [] },
      before_food: false,
      after_food: false,
      duration_days: '1',
      route: 'ORAL',
      instructions: ''
    }],
    general_instructions: '',
    diet_instructions: '',
    follow_up_date: ''
  });

  useEffect(() => {
    loadPrescriptions();
    loadPatients();
  }, []);

  const loadPrescriptions = async () => {
    try {
      setLoading(true);
      const response = await getDoctorPrescriptions();
      setPrescriptions(response?.data || response || []);
    } catch (error) {
      console.error('Error loading prescriptions:', error);
      Alert.alert('Error', 'Failed to load prescriptions');
    } finally {
      setLoading(false);
    }
  };

  const loadPatients = async () => {
    setPatients([
      { patient_id: 'P001', name: 'Ravi Kumar' },
      { patient_id: 'P002', name: 'Anita Sharma' },
      { patient_id: 'P003', name: 'Suresh Patel' },
      { patient_id: 'P004', name: 'Priya Singh' },
      { patient_id: 'P005', name: 'Rajesh Kumar' }
    ]);
  };

  const handleCreatePrescription = async () => {
    try {
      setLoading(true);
      if (!newPrescription.patient_ref || !newPrescription.diagnosis) {
        Alert.alert('Error', 'Please fill in all required fields (Patient, Diagnosis)');
        setLoading(false);
        return;
      }

      const validMedicines = newPrescription.medicines.filter(med =>
        med.medicine_name && med.dosage_text && med.frequency && parseInt(med.duration_days) > 0
      );

      if (validMedicines.length === 0) {
        Alert.alert('Error', 'Please add at least one valid medicine');
        setLoading(false);
        return;
      }

      const prescriptionData = {
        ...newPrescription,
        medicines: validMedicines.map(m => ({
          ...m, 
          quantity: parseInt(m.quantity) || 1, 
          duration_days: parseInt(m.duration_days) || 1
        }))
      };

      await createPrescription(prescriptionData);
      Alert.alert('Success', 'Prescription created successfully!');
      setIsNewModalOpen(false);
      resetNewPrescriptionForm();
      loadPrescriptions();
    } catch (error) {
      console.error('Error creating prescription:', error);
      Alert.alert('Error', error.response?.data?.detail || 'Failed to create prescription');
    } finally {
      setLoading(false);
    }
  };

  const handleViewPrescription = async (prescription) => {
    try {
      setLoading(true);
      const details = await getPrescriptionDetails(prescription.prescription_id || prescription.id);
      setSelectedPrescription(details || prescription);
      setIsViewModalOpen(true);
    } catch (error) {
      console.error('Error fetching details:', error);
      setSelectedPrescription(prescription);
      setIsViewModalOpen(true);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPDF = async (prescription) => {
    try {
      Alert.alert('Info', 'Downloading PDF...');
      await downloadPrescriptionPDF(prescription.prescription_id || prescription.id);
      Alert.alert('Success', 'PDF downloaded successfully!');
    } catch (error) {
      console.error('Error downloading PDF:', error);
      Alert.alert('Error', 'Failed to download PDF');
    }
  };

  const handleMedicineSearch = async (query) => {
    if (query.length < 2) {
      setMedicineSearchResults([]);
      return;
    }
    try {
      setSearchingMedicines(true);
      const results = await searchMedicines(query);
      setMedicineSearchResults(results?.data || results || []);
    } catch (error) {
      console.error('Error searching medicines:', error);
    } finally {
      setSearchingMedicines(false);
    }
  };

  const addMedicine = () => {
    setNewPrescription(prev => ({
      ...prev,
      medicines: [...prev.medicines, {
        medicine_name: '', medicine_id: '', quantity: '1', dosage_text: '', frequency: '',
        timing: { morning: false, afternoon: false, night: false, times: [] },
        before_food: false, after_food: false, duration_days: '1', route: 'ORAL', instructions: ''
      }]
    }));
  };

  const removeMedicine = (index) => {
    setNewPrescription(prev => ({
      ...prev,
      medicines: prev.medicines.filter((_, i) => i !== index)
    }));
  };

  const updateMedicine = (index, field, value) => {
    setNewPrescription(prev => ({
      ...prev,
      medicines: prev.medicines.map((med, i) =>
        i === index ? { ...med, [field]: value } : med
      )
    }));
  };

  const selectMedicine = (index, medicine) => {
    setNewPrescription(prev => ({
      ...prev,
      medicines: prev.medicines.map((med, i) =>
        i === index ? {
          ...med,
          medicine_name: medicine.brand_name || medicine.generic_name,
          medicine_id: medicine.medicine_id,
          dosage_text: `${medicine.strength || ''}`.trim(),
          medicine_code: medicine.medicine_code
        } : med
      )
    }));
    setMedicineSearchResults([]);
    setMedicineSearchQuery('');
  };

  const resetNewPrescriptionForm = () => {
    setNewPrescription({
      patient_ref: '', diagnosis: '', symptoms: '',
      medicines: [{
        medicine_name: '', medicine_id: '', quantity: '1', dosage_text: '', frequency: '',
        timing: { morning: false, afternoon: false, night: false, times: [] },
        before_food: false, after_food: false, duration_days: '1', route: 'ORAL', instructions: ''
      }],
      general_instructions: '', diet_instructions: '', follow_up_date: ''
    });
    setMedicineSearchResults([]);
    setMedicineSearchQuery('');
  };

  const handleInputChange = (field, value) => {
    setNewPrescription(prev => ({ ...prev, [field]: value }));
  };

  const tableColumns = [
    { key: 'prescription_number', title: 'Prescription #', width: 'w-32' },
    { key: 'patient_name', title: 'Patient', width: 'w-40' },
    { key: 'diagnosis', title: 'Diagnosis', width: 'w-40' },
    { key: 'total_medicines', title: 'Medicines', width: 'w-24', render: (_, row) => <Text className="text-center">{row.total_medicines || row.medicines?.length || 0}</Text> },
    { key: 'prescription_date', title: 'Date', width: 'w-28', render: (_, row) => <Text>{row.prescription_date || row.created_at?.substring(0,10)}</Text> },
    { key: 'is_dispensed', title: 'Status', width: 'w-28', render: (_, row) => (
        <View className={`px-2 py-1 rounded-full self-start ${row.is_dispensed ? 'bg-green-100' : 'bg-yellow-100'}`}>
          <Text className={`text-xs font-bold ${row.is_dispensed ? 'text-green-800' : 'text-yellow-800'}`}>
            {row.is_dispensed ? 'Dispensed' : 'Pending'}
          </Text>
        </View>
    )},
    { key: 'actions', title: 'Actions', width: 'w-24', render: (_, row) => (
      <View className="flex-row gap-4">
        <TouchableOpacity onPress={() => handleViewPrescription(row)}>
          <Ionicons name="eye" size={20} color="#2563eb" />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => handleDownloadPDF(row)}>
          <Ionicons name="download" size={20} color="#16a34a" />
        </TouchableOpacity>
      </View>
    )}
  ];

  return (
    <View className="flex-1 bg-[#F8FAFC]">
      <ScrollView contentContainerStyle={{ padding: 16 }} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View className="flex-row items-center justify-between mb-6">
          <Text className="text-2xl font-black text-gray-800">Prescriptions</Text>
          <TouchableOpacity
            onPress={() => setIsNewModalOpen(true)}
            className="bg-blue-600 px-4 py-2 rounded-lg flex-row items-center shadow-sm"
          >
            <Ionicons name="add" size={20} color="#fff" />
            <Text className="text-white font-bold ml-2">New Prescription</Text>
          </TouchableOpacity>
        </View>

        {loading && !isNewModalOpen && !isViewModalOpen ? (
          <ActivityIndicator size="large" color="#2563eb" />
        ) : (
          <DataTable 
            columns={tableColumns} 
            data={prescriptions} 
          />
        )}

        {/* Commonly Prescribed Medicines */}
        <View className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
          <Text className="text-lg font-bold text-gray-800 mb-4">Commonly Prescribed Medicines</Text>
          <View className="flex-row flex-wrap justify-between">
            {[
              { name: 'Paracetamol', use: 'Pain Relief', color: '#3b82f6' },
              { name: 'Ibuprofen', use: 'Anti-inflammatory', color: '#10b981' },
              { name: 'Amoxicillin', use: 'Antibiotic', color: '#8b5cf6' },
              { name: 'Cetirizine', use: 'Antihistamine', color: '#eab308' }
            ].map((med, index) => (
              <TouchableOpacity
                key={index}
                onPress={() => {
                  handleMedicineSearch(med.name);
                  setIsNewModalOpen(true);
                }}
                className="w-[48%] bg-gray-50 border border-gray-200 rounded-xl p-4 mb-3 items-center"
              >
                <MaterialCommunityIcons name="pill" size={28} color={med.color} />
                <Text className="font-bold text-gray-800 mt-2 text-center">{med.name}</Text>
                <Text className="text-xs text-gray-500 mt-1 text-center">{med.use}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </ScrollView>

      {/* New Prescription Modal */}
      <Modal visible={isNewModalOpen} animationType="slide" presentationStyle="formSheet">
        <View className="flex-1 bg-white">
          <View className="flex-row justify-between items-center p-4 border-b border-gray-200">
            <Text className="text-xl font-bold text-gray-800">Create New Prescription</Text>
            <TouchableOpacity onPress={() => setIsNewModalOpen(false)}>
              <Ionicons name="close" size={24} color="#6b7280" />
            </TouchableOpacity>
          </View>

          <ScrollView className="flex-1 p-5" keyboardShouldPersistTaps="handled">
            <Text className="text-lg font-bold text-gray-800 mb-4">Patient Information</Text>
            
            <View className="mb-4">
              <Text className="text-sm font-bold text-gray-700 mb-1">Patient *</Text>
              <TextInput
                className="border border-gray-300 rounded-lg px-4 py-3 bg-gray-50 text-gray-800"
                value={newPrescription.patient_ref}
                onChangeText={(val) => handleInputChange('patient_ref', val)}
                placeholder="Enter Patient ID (e.g. P001)"
              />
            </View>

            <View className="mb-4">
              <Text className="text-sm font-bold text-gray-700 mb-1">Diagnosis *</Text>
              <TextInput
                className="border border-gray-300 rounded-lg px-4 py-3 bg-gray-50 text-gray-800"
                value={newPrescription.diagnosis}
                onChangeText={(val) => handleInputChange('diagnosis', val)}
                placeholder="Enter diagnosis..."
              />
            </View>

            <View className="mb-6">
              <Text className="text-sm font-bold text-gray-700 mb-1">Symptoms</Text>
              <TextInput
                className="border border-gray-300 rounded-lg px-4 py-3 bg-gray-50 text-gray-800"
                value={newPrescription.symptoms}
                onChangeText={(val) => handleInputChange('symptoms', val)}
                placeholder="Patient symptoms..."
                multiline
                numberOfLines={3}
                textAlignVertical="top"
              />
            </View>

            <View className="flex-row justify-between items-center mb-4">
              <Text className="text-lg font-bold text-gray-800">Medicines</Text>
              <TouchableOpacity onPress={addMedicine} className="bg-blue-100 px-4 py-2 rounded-lg flex-row items-center">
                <Ionicons name="add" size={16} color="#1d4ed8" />
                <Text className="text-blue-800 font-bold ml-1">Add Medicine</Text>
              </TouchableOpacity>
            </View>

            {newPrescription.medicines.map((medicine, index) => (
              <View key={index} className="bg-gray-50 border border-gray-200 rounded-xl p-4 mb-4">
                <View className="flex-row justify-between items-center mb-3">
                  <Text className="font-bold text-gray-800">Medicine {index + 1}</Text>
                  {newPrescription.medicines.length > 1 && (
                    <TouchableOpacity onPress={() => removeMedicine(index)}>
                      <Ionicons name="trash" size={20} color="#ef4444" />
                    </TouchableOpacity>
                  )}
                </View>

                <View className="mb-3 z-50">
                  <Text className="text-sm font-bold text-gray-700 mb-1">Medicine Search *</Text>
                  <TextInput
                    className="border border-gray-300 rounded-lg px-4 py-3 bg-white text-gray-800"
                    value={index === newPrescription.medicines.length - 1 && medicineSearchQuery ? medicineSearchQuery : medicine.medicine_name}
                    onChangeText={(val) => {
                      if (index === newPrescription.medicines.length - 1) {
                        setMedicineSearchQuery(val);
                        handleMedicineSearch(val);
                      } else {
                        updateMedicine(index, 'medicine_name', val);
                      }
                    }}
                    placeholder="Search medicine by name..."
                  />
                  {medicineSearchResults.length > 0 && index === newPrescription.medicines.length - 1 && (
                    <View className="absolute top-16 left-0 right-0 bg-white border border-gray-200 rounded-lg shadow-lg max-h-48 overflow-hidden z-50">
                      <ScrollView nestedScrollEnabled={true} keyboardShouldPersistTaps="handled">
                        {medicineSearchResults.map((result, idx) => (
                          <TouchableOpacity
                            key={idx}
                            onPress={() => selectMedicine(index, result)}
                            className="p-3 border-b border-gray-100 bg-white"
                          >
                            <Text className="font-bold text-gray-800">{result.brand_name || result.generic_name}</Text>
                            <Text className="text-xs text-gray-500">{result.generic_name} {result.strength} - {result.dosage_form}</Text>
                          </TouchableOpacity>
                        ))}
                      </ScrollView>
                    </View>
                  )}
                </View>

                <View className="flex-row gap-3 mb-3 -z-10">
                  <View className="flex-1">
                    <Text className="text-sm font-bold text-gray-700 mb-1">Quantity *</Text>
                    <TextInput
                      className="border border-gray-300 rounded-lg px-4 py-3 bg-white text-gray-800"
                      keyboardType="numeric"
                      value={medicine.quantity}
                      onChangeText={(val) => updateMedicine(index, 'quantity', val)}
                    />
                  </View>
                  <View className="flex-1">
                    <Text className="text-sm font-bold text-gray-700 mb-1">Dosage *</Text>
                    <TextInput
                      className="border border-gray-300 rounded-lg px-4 py-3 bg-white text-gray-800"
                      value={medicine.dosage_text}
                      onChangeText={(val) => updateMedicine(index, 'dosage_text', val)}
                      placeholder="e.g., 500mg"
                    />
                  </View>
                </View>

                <View className="flex-row gap-3 mb-3 -z-10">
                  <View className="flex-1">
                    <Text className="text-sm font-bold text-gray-700 mb-1">Frequency *</Text>
                    <TextInput
                      className="border border-gray-300 rounded-lg px-4 py-3 bg-white text-gray-800"
                      value={medicine.frequency}
                      onChangeText={(val) => updateMedicine(index, 'frequency', val)}
                      placeholder="e.g., OD, BD"
                    />
                  </View>
                  <View className="flex-1">
                    <Text className="text-sm font-bold text-gray-700 mb-1">Duration (days) *</Text>
                    <TextInput
                      className="border border-gray-300 rounded-lg px-4 py-3 bg-white text-gray-800"
                      keyboardType="numeric"
                      value={medicine.duration_days}
                      onChangeText={(val) => updateMedicine(index, 'duration_days', val)}
                    />
                  </View>
                </View>

                <View className="flex-row gap-3 mb-3 -z-10">
                  <View className="flex-1">
                    <Text className="text-sm font-bold text-gray-700 mb-1">Route</Text>
                    <TextInput
                      className="border border-gray-300 rounded-lg px-4 py-3 bg-white text-gray-800"
                      value={medicine.route}
                      onChangeText={(val) => updateMedicine(index, 'route', val)}
                      placeholder="ORAL"
                    />
                  </View>
                </View>

                <View className="mb-3 -z-10">
                  <Text className="text-sm font-bold text-gray-700 mb-2">Food Instructions</Text>
                  <View className="flex-row gap-6">
                    <TouchableOpacity 
                      className="flex-row items-center"
                      onPress={() => updateMedicine(index, 'before_food', !medicine.before_food)}
                    >
                      <View className={`w-5 h-5 rounded border ${medicine.before_food ? 'bg-blue-600 border-blue-600' : 'border-gray-400'} items-center justify-center mr-2`}>
                        {medicine.before_food && <Ionicons name="checkmark" size={14} color="#fff" />}
                      </View>
                      <Text className="text-gray-700">Before Food</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                      className="flex-row items-center"
                      onPress={() => updateMedicine(index, 'after_food', !medicine.after_food)}
                    >
                      <View className={`w-5 h-5 rounded border ${medicine.after_food ? 'bg-blue-600 border-blue-600' : 'border-gray-400'} items-center justify-center mr-2`}>
                        {medicine.after_food && <Ionicons name="checkmark" size={14} color="#fff" />}
                      </View>
                      <Text className="text-gray-700">After Food</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <View className="-z-10">
                  <Text className="text-sm font-bold text-gray-700 mb-1">Instructions</Text>
                  <TextInput
                    className="border border-gray-300 rounded-lg px-4 py-3 bg-white text-gray-800"
                    value={medicine.instructions}
                    onChangeText={(val) => updateMedicine(index, 'instructions', val)}
                    placeholder="Specific instructions..."
                  />
                </View>
              </View>
            ))}

            <Text className="text-lg font-bold text-gray-800 mt-4 mb-4">Additional Instructions</Text>

            <View className="mb-4">
              <Text className="text-sm font-bold text-gray-700 mb-1">General Instructions</Text>
              <TextInput
                className="border border-gray-300 rounded-lg px-4 py-3 bg-gray-50 text-gray-800"
                value={newPrescription.general_instructions}
                onChangeText={(val) => handleInputChange('general_instructions', val)}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
              />
            </View>

            <View className="mb-8">
              <Text className="text-sm font-bold text-gray-700 mb-1">Diet Instructions</Text>
              <TextInput
                className="border border-gray-300 rounded-lg px-4 py-3 bg-gray-50 text-gray-800"
                value={newPrescription.diet_instructions}
                onChangeText={(val) => handleInputChange('diet_instructions', val)}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
              />
            </View>

          </ScrollView>

          <View className="flex-row border-t border-gray-200 p-4 bg-white gap-4">
            <TouchableOpacity 
              className="flex-1 py-3 bg-gray-100 rounded-lg items-center"
              onPress={() => setIsNewModalOpen(false)}
            >
              <Text className="font-bold text-gray-700">Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              className="flex-1 py-3 bg-blue-600 rounded-lg items-center flex-row justify-center"
              onPress={handleCreatePrescription}
              disabled={loading}
            >
              {loading && <ActivityIndicator size="small" color="#fff" style={{marginRight: 8}} />}
              <Text className="font-bold text-white">Create Prescription</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* View Prescription Modal */}
      <Modal visible={isViewModalOpen} animationType="slide" presentationStyle="formSheet">
        <View className="flex-1 bg-white">
          <View className="flex-row justify-between items-center p-4 border-b border-gray-200">
            <Text className="text-xl font-bold text-gray-800">Prescription Details</Text>
            <TouchableOpacity onPress={() => setIsViewModalOpen(false)}>
              <Ionicons name="close" size={24} color="#6b7280" />
            </TouchableOpacity>
          </View>

          {selectedPrescription && (
            <ScrollView className="flex-1 p-5">
              <View className="bg-gray-50 rounded-xl p-4 mb-6">
                <View className="flex-row justify-between mb-2">
                  <View>
                    <Text className="font-bold text-lg text-gray-900">{selectedPrescription.prescription_number || `ID: ${selectedPrescription.id}`}</Text>
                    <Text className="text-gray-500">Date: {selectedPrescription.prescription_date || selectedPrescription.created_at?.substring(0,10)}</Text>
                  </View>
                  <View className={`px-3 py-1 rounded-full self-start ${selectedPrescription.is_dispensed ? 'bg-green-100' : 'bg-yellow-100'}`}>
                    <Text className={`font-bold ${selectedPrescription.is_dispensed ? 'text-green-800' : 'text-yellow-800'}`}>
                      {selectedPrescription.is_dispensed ? 'Dispensed' : 'Pending'}
                    </Text>
                  </View>
                </View>
              </View>

              <View className="flex-row flex-wrap mb-6 border-b border-gray-100 pb-6">
                <View className="w-1/2 mb-4">
                  <Text className="text-sm font-bold text-gray-500 mb-1">Patient Information</Text>
                  <Text className="text-gray-900 font-medium">Name: {selectedPrescription.patient_name || 'N/A'}</Text>
                  <Text className="text-gray-900 font-medium mt-1">ID: {selectedPrescription.patient_ref}</Text>
                </View>
                <View className="w-1/2 mb-4">
                  <Text className="text-sm font-bold text-gray-500 mb-1">Doctor Information</Text>
                  <Text className="text-gray-900 font-medium">Name: {selectedPrescription.doctor_name || 'N/A'}</Text>
                </View>
              </View>

              <View className="mb-6">
                <Text className="text-sm font-bold text-gray-500 mb-2">Diagnosis</Text>
                <View className="bg-gray-50 p-4 rounded-xl">
                  <Text className="text-gray-800">{selectedPrescription.diagnosis || 'N/A'}</Text>
                </View>
                
                {selectedPrescription.symptoms ? (
                  <View className="mt-4">
                    <Text className="text-sm font-bold text-gray-500 mb-2">Symptoms</Text>
                    <View className="bg-gray-50 p-4 rounded-xl">
                      <Text className="text-gray-800">{selectedPrescription.symptoms}</Text>
                    </View>
                  </View>
                ) : null}
              </View>

              <View className="mb-6">
                <Text className="text-lg font-bold text-gray-800 mb-4">Medicines ({selectedPrescription.medicines?.length || 0})</Text>
                {selectedPrescription.medicines?.map((med, idx) => (
                  <View key={idx} className="border border-gray-200 rounded-xl p-4 mb-3 bg-gray-50">
                    <View className="flex-row flex-wrap">
                      <View className="w-1/2 mb-3">
                        <Text className="text-gray-900"><Text className="font-bold">Medicine:</Text> {med.brand_name || med.medicine_name}</Text>
                        <Text className="text-gray-900 mt-1"><Text className="font-bold">Generic:</Text> {med.generic_name}</Text>
                        <Text className="text-gray-900 mt-1"><Text className="font-bold">Dosage:</Text> {med.dosage_text}</Text>
                        <Text className="text-gray-900 mt-1"><Text className="font-bold">Quantity:</Text> {med.quantity}</Text>
                      </View>
                      <View className="w-1/2 mb-3">
                        <Text className="text-gray-900"><Text className="font-bold">Frequency:</Text> {med.frequency}</Text>
                        <Text className="text-gray-900 mt-1"><Text className="font-bold">Duration:</Text> {med.duration_days} days</Text>
                        <Text className="text-gray-900 mt-1"><Text className="font-bold">Route:</Text> {med.route}</Text>
                        <Text className="text-gray-900 mt-1">
                          <Text className="font-bold">Food:</Text>{' '}
                          {med.before_food ? 'Before' : med.after_food ? 'After' : 'No restriction'}
                        </Text>
                      </View>
                    </View>
                    {med.instructions ? (
                      <View className="mt-2 pt-2 border-t border-gray-200">
                        <Text className="text-gray-800"><Text className="font-bold">Instructions:</Text> {med.instructions}</Text>
                      </View>
                    ) : null}
                  </View>
                ))}
              </View>

              {(selectedPrescription.general_instructions || selectedPrescription.diet_instructions) && (
                <View className="mb-6">
                  {selectedPrescription.general_instructions && (
                    <View className="mb-4">
                      <Text className="text-sm font-bold text-gray-500 mb-2">General Instructions</Text>
                      <View className="bg-gray-50 p-4 rounded-xl">
                        <Text className="text-gray-800">{selectedPrescription.general_instructions}</Text>
                      </View>
                    </View>
                  )}
                  {selectedPrescription.diet_instructions && (
                    <View className="mb-4">
                      <Text className="text-sm font-bold text-gray-500 mb-2">Diet Instructions</Text>
                      <View className="bg-gray-50 p-4 rounded-xl">
                        <Text className="text-gray-800">{selectedPrescription.diet_instructions}</Text>
                      </View>
                    </View>
                  )}
                </View>
              )}
              
              <View className="h-10" />
            </ScrollView>
          )}

          <View className="flex-row border-t border-gray-200 p-4 bg-white gap-4">
            <TouchableOpacity 
              className="flex-1 py-3 bg-gray-100 rounded-lg items-center"
              onPress={() => setIsViewModalOpen(false)}
            >
              <Text className="font-bold text-gray-700">Close</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              className="flex-1 py-3 bg-green-600 rounded-lg items-center flex-row justify-center"
              onPress={() => handleDownloadPDF(selectedPrescription)}
            >
              <Ionicons name="download" size={20} color="#fff" />
              <Text className="font-bold text-white ml-2">Download PDF</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default function Prescriptions() {
  return (
    <DoctorLayout>
      <PrescriptionsContent />
    </DoctorLayout>
  );
}
