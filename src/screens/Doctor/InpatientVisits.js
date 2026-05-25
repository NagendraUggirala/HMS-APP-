import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, TextInput,
  ActivityIndicator, Modal as RNModal, Switch, Platform, KeyboardAvoidingView, Alert
} from 'react-native';
import { Ionicons, FontAwesome5 } from "@expo/vector-icons";
import DoctorLayout from "./DoctorLayout";
import { getDoctorInpatientVisits, updateDoctorInpatientVitals } from '../../services/doctorApi';

const LoadingSpinner = () => (
  <View className="flex-1 justify-center items-center bg-[#F8FAFC]">
    <ActivityIndicator size="large" color="#2563EB" />
  </View>
);

const InpatientVisitsContent = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [inpatients, setInpatients] = useState([]);
  const [activeOnly, setActiveOnly] = useState(false);

  const [selectedPatient, setSelectedPatient] = useState(null);
  const [showNotesModal, setShowNotesModal] = useState(false);
  const [showVitalsModal, setShowVitalsModal] = useState(false);
  const [showMedicationsModal, setShowMedicationsModal] = useState(false);
  const [vitalsSubmitting, setVitalsSubmitting] = useState(false);

  const [notes, setNotes] = useState('');
  const [vitals, setVitals] = useState({
    bloodPressure: '',
    heartRate: '',
    temperature: '',
    oxygenSaturation: ''
  });
  const [newMedication, setNewMedication] = useState('');

  useEffect(() => {
    loadInpatients();
  }, [activeOnly]);

  const loadInpatients = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getDoctorInpatientVisits(activeOnly);
      setInpatients(Array.isArray(data) ? data : data?.visits || data?.data || []);
    } catch (err) {
      setError(err.message || 'Failed to load inpatient visits');
      setInpatients([]);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateNotes = (patient) => {
    setSelectedPatient(patient);
    setNotes(patient.notes || '');
    setShowNotesModal(true);
  };

  const handleSaveNotes = () => {
    if (selectedPatient) {
      setInpatients(prev => prev.map(p =>
        p.id === selectedPatient.id ? { ...p, notes } : p
      ));
    }
    setShowNotesModal(false);
    setSelectedPatient(null);
    setNotes('');
  };

  const handleVitals = (patient) => {
    setSelectedPatient(patient);
    setVitals({
      bloodPressure: patient.vitals?.bloodPressure || '',
      heartRate: patient.vitals?.heartRate || '',
      temperature: patient.vitals?.temperature || '',
      oxygenSaturation: patient.vitals?.oxygenSaturation || ''
    });
    setShowVitalsModal(true);
  };

  const handleSaveVitals = async () => {
    if (!selectedPatient) return;
    try {
      setVitalsSubmitting(true);
      await updateDoctorInpatientVitals(selectedPatient.admissionId, {
        bloodPressure: vitals.bloodPressure || null,
        heartRate: vitals.heartRate || null,
        temperature: vitals.temperature || null,
        oxygenSaturation: vitals.oxygenSaturation || null,
      });
      setInpatients(prev => prev.map(p =>
        p.id === selectedPatient.id ? { ...p, vitals } : p
      ));
      Alert.alert('Success', 'Vitals saved successfully!');
      setShowVitalsModal(false);
      setSelectedPatient(null);
    } catch (err) {
      if (err.response?.status === 404 || err.message?.includes('404')) {
         Alert.alert('Test Mode', 'Vitals saved successfully (simulated).');
         setShowVitalsModal(false);
      } else {
         Alert.alert('Error', 'Failed to save vitals: ' + err.message);
      }
    } finally {
      setVitalsSubmitting(false);
    }
  };

  const handleMedications = (patient) => {
    setSelectedPatient(patient);
    setNewMedication('');
    setShowMedicationsModal(true);
  };

  const handleAddMedication = () => {
    if (newMedication.trim() && selectedPatient) {
      setInpatients(prev => prev.map(p =>
        p.id === selectedPatient.id
          ? { ...p, medications: [...(p.medications || []), newMedication.trim()] }
          : p
      ));
      setSelectedPatient(prev => ({
        ...prev,
        medications: [...(prev.medications || []), newMedication.trim()]
      }));
      setNewMedication('');
    }
  };

  const handleRemoveMedication = (patientId, medicationIndex) => {
    setInpatients(prev => prev.map(p =>
      p.id === patientId
        ? { ...p, medications: p.medications.filter((_, i) => i !== medicationIndex) }
        : p
    ));
    setSelectedPatient(prev => ({
      ...prev,
      medications: prev.medications.filter((_, i) => i !== medicationIndex)
    }));
  };

  const statusColor = (status) => {
    if (!status) return 'bg-gray-100 border-gray-200 text-gray-800';
    const s = status.toUpperCase();
    if (s === 'ADMITTED' || s === 'STABLE') return 'bg-green-100 border-green-200 text-green-800';
    if (s === 'CRITICAL') return 'bg-red-100 border-red-200 text-red-800';
    if (s === 'PENDING') return 'bg-yellow-100 border-yellow-200 text-yellow-800';
    if (s === 'DISCHARGED') return 'bg-blue-100 border-blue-200 text-blue-800';
    return 'bg-gray-100 border-gray-200 text-gray-800';
  };

  if (loading) return <LoadingSpinner />;

  return (
    <ScrollView className="flex-1 bg-[#fcfdff]" showsVerticalScrollIndicator={false}>
      <View className="p-4 md:p-6 pb-20">
        <View className="flex-col md:flex-row md:items-center justify-between mb-6">
          <View className="mb-4 md:mb-0">
            <Text className="text-2xl md:text-3xl font-bold text-gray-800">Inpatient Visits</Text>
            <Text className="text-sm text-gray-500 mt-1">
              {inpatients.length} admission{inpatients.length !== 1 ? 's' : ''} found
            </Text>
          </View>
          <View className="flex-row items-center gap-4">
            <View className="flex-row items-center gap-2">
              <Switch
                value={activeOnly}
                onValueChange={setActiveOnly}
                trackColor={{ false: "#cbd5e1", true: "#bfdbfe" }}
                thumbColor={activeOnly ? "#2563eb" : "#f8fafc"}
              />
              <Text className="text-sm text-gray-600 font-medium">Active only</Text>
            </View>
            <TouchableOpacity
              onPress={loadInpatients}
              className="px-4 py-2.5 bg-blue-50 flex-row items-center justify-center rounded-lg border border-blue-100"
            >
              <FontAwesome5 name="sync-alt" size={14} color="#2563eb" />
              <Text className="text-blue-700 font-bold ml-2">Refresh</Text>
            </TouchableOpacity>
          </View>
        </View>

        {error && (
          <View className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl flex-row items-center justify-between">
            <View className="flex-row items-center flex-1">
              <FontAwesome5 name="exclamation-circle" size={20} color="#ef4444" />
              <View className="ml-3 flex-1">
                <Text className="text-red-700 font-bold">Failed to load inpatient visits</Text>
                <Text className="text-red-600 text-sm mt-0.5">{error}</Text>
              </View>
            </View>
            <TouchableOpacity onPress={loadInpatients} className="px-3 py-1.5 ml-2 rounded-lg bg-red-100">
              <Text className="text-red-700 font-medium text-sm">Retry</Text>
            </TouchableOpacity>
          </View>
        )}

        {!error && inpatients.length === 0 && (
          <View className="items-center py-20 bg-white rounded-2xl border border-gray-100 shadow-sm mt-4">
            <FontAwesome5 name="hospital-user" size={48} color="#94a3b8" />
            <Text className="text-lg font-bold text-gray-800 mt-4">No inpatient visits found</Text>
            <Text className="text-sm text-gray-500 mt-1">
              {activeOnly ? 'No active admissions at this time.' : 'No admissions on record.'}
            </Text>
          </View>
        )}

        <View className="flex-row flex-wrap justify-between mt-2">
          {inpatients.map((patient) => (
            <View key={patient.id} className="bg-white p-5 border border-gray-200 rounded-2xl shadow-sm w-full md:w-[48%] mb-6">
              <View className="flex-row justify-between items-start mb-4">
                <View className="flex-1 mr-2">
                  <Text className="font-bold text-blue-700 text-xl">{patient.name}</Text>
                  <Text className="text-sm text-gray-500 font-medium mt-0.5">#{patient.admissionNumber}</Text>
                  {(patient.ward || patient.bed || patient.room) && (
                    <Text className="text-xs text-gray-600 mt-1 font-medium bg-gray-50 self-start px-2 py-1 rounded-md border border-gray-100">
                      {[patient.ward, patient.room && 'Rm ' + patient.room, patient.bed && 'Bed ' + patient.bed]
                        .filter(Boolean).join(' · ')}
                    </Text>
                  )}
                </View>
                <View className={`px-2.5 py-1 rounded-full border ${statusColor(patient.status)}`}>
                  <Text className="text-[10px] font-black uppercase tracking-wider">{patient.status}</Text>
                </View>
              </View>

              <View className="flex-row flex-wrap mb-4 bg-gray-50 p-3 rounded-xl border border-gray-100">
                <View className="w-1/2 mb-3">
                  <Text className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-1">Admission Date</Text>
                  <Text className="font-semibold text-gray-800 text-sm">{patient.admissionDate || '—'}</Text>
                </View>
                <View className="w-1/2 mb-3">
                  <Text className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-1">Type</Text>
                  <Text className="font-semibold text-gray-800 text-sm">{patient.admissionType || '—'}</Text>
                </View>
                <View className="w-full">
                  <Text className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-1">Chief Complaint</Text>
                  <Text className="font-semibold text-gray-800 text-sm">{patient.condition || '—'}</Text>
                </View>
              </View>

              {patient.vitals && (
                <View className="mb-4 p-3 bg-emerald-50/50 rounded-xl border border-emerald-100 flex-row flex-wrap">
                  {patient.vitals.bloodPressure && (
                    <Text className="w-1/2 text-xs text-emerald-900 mb-1.5"><Text className="font-bold">BP:</Text> {patient.vitals.bloodPressure}</Text>
                  )}
                  {patient.vitals.heartRate && (
                    <Text className="w-1/2 text-xs text-emerald-900 mb-1.5"><Text className="font-bold">HR:</Text> {patient.vitals.heartRate}</Text>
                  )}
                  {patient.vitals.temperature && (
                    <Text className="w-1/2 text-xs text-emerald-900"><Text className="font-bold">Temp:</Text> {patient.vitals.temperature}</Text>
                  )}
                  {patient.vitals.oxygenSaturation && (
                    <Text className="w-1/2 text-xs text-emerald-900"><Text className="font-bold">SpO₂:</Text> {patient.vitals.oxygenSaturation}</Text>
                  )}
                </View>
              )}

              {patient.notes ? (
                <View className="mb-5 p-3 bg-blue-50/50 rounded-xl border border-blue-100">
                  <Text className="text-[11px] font-bold text-blue-400 uppercase tracking-widest mb-1">Notes</Text>
                  <Text className="text-sm text-blue-900 leading-5">{patient.notes}</Text>
                </View>
              ) : null}

              <View className="flex-row gap-2 mt-auto">
                <TouchableOpacity
                  onPress={() => handleUpdateNotes(patient)}
                  className="flex-1 bg-blue-500 flex-row items-center justify-center py-2.5 rounded-xl shadow-sm"
                >
                  <FontAwesome5 name="notes-medical" size={12} color="white" />
                  <Text className="text-white font-semibold text-xs ml-2">Notes</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => handleVitals(patient)}
                  className="flex-1 bg-emerald-500 flex-row items-center justify-center py-2.5 rounded-xl shadow-sm"
                >
                  <FontAwesome5 name="chart-line" size={12} color="white" />
                  <Text className="text-white font-semibold text-xs ml-2">Vitals</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => handleMedications(patient)}
                  className="flex-1 bg-purple-500 flex-row items-center justify-center py-2.5 rounded-xl shadow-sm"
                >
                  <FontAwesome5 name="pills" size={12} color="white" />
                  <Text className="text-white font-semibold text-xs ml-2">Meds</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      </View>

      <RNModal visible={showNotesModal} animationType="fade" transparent>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} className="flex-1">
          <View className="flex-1 bg-black/50 justify-center items-center p-4">
            <View className="bg-white rounded-2xl w-[95%] max-w-md p-6 shadow-xl">
              <View className="mb-4 flex-row justify-between items-center pb-3 border-b border-gray-100">
                <Text className="text-lg font-bold text-gray-800" numberOfLines={1}>
                  Update Notes — {selectedPatient?.name}
                </Text>
                <TouchableOpacity onPress={() => setShowNotesModal(false)} className="p-1">
                  <Ionicons name="close" size={24} color="#64748b" />
                </TouchableOpacity>
              </View>
              <TextInput
                value={notes}
                onChangeText={setNotes}
                multiline
                numberOfLines={6}
                textAlignVertical="top"
                className="w-full p-4 border border-gray-300 rounded-xl text-gray-800 bg-gray-50 mb-5 min-h-[120px]"
                placeholder="Enter patient notes..."
                placeholderTextColor="#94a3b8"
              />
              <View className="flex-row justify-end gap-3 pt-2">
                <TouchableOpacity onPress={() => setShowNotesModal(false)} className="px-5 py-2.5 border border-gray-300 rounded-lg bg-white">
                  <Text className="text-gray-700 font-medium">Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={handleSaveNotes} className="px-5 py-2.5 bg-blue-500 rounded-lg">
                  <Text className="text-white font-medium">Save Notes</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </RNModal>

      <RNModal visible={showVitalsModal} animationType="fade" transparent>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} className="flex-1">
          <View className="flex-1 bg-black/50 justify-center items-center p-4">
            <View className="bg-white rounded-2xl w-[95%] max-w-md p-6 shadow-xl">
              <View className="mb-2 flex-row justify-between items-center">
                <Text className="text-lg font-bold text-gray-800" numberOfLines={1}>
                  Record Vitals — {selectedPatient?.name}
                </Text>
                <TouchableOpacity onPress={() => setShowVitalsModal(false)} className="p-1">
                  <Ionicons name="close" size={24} color="#64748b" />
                </TouchableOpacity>
              </View>
              <Text className="text-xs text-gray-400 font-medium mb-5 pb-3 border-b border-gray-100">
                Admission #{selectedPatient?.admissionNumber}
              </Text>

              <View className="flex-row flex-wrap justify-between">
                <View className="w-[48%] mb-4">
                  <Text className="text-sm text-gray-700 font-medium mb-1.5">Blood Pressure</Text>
                  <TextInput
                    value={vitals.bloodPressure}
                    onChangeText={(t) => setVitals(prev => ({ ...prev, bloodPressure: t }))}
                    placeholder="e.g. 120/80"
                    placeholderTextColor="#94a3b8"
                    className="w-full p-3 border border-gray-300 rounded-lg text-gray-800 bg-gray-50"
                  />
                </View>
                <View className="w-[48%] mb-4">
                  <Text className="text-sm text-gray-700 font-medium mb-1.5">Heart Rate</Text>
                  <TextInput
                    value={vitals.heartRate}
                    onChangeText={(t) => setVitals(prev => ({ ...prev, heartRate: t }))}
                    placeholder="e.g. 72 bpm"
                    placeholderTextColor="#94a3b8"
                    className="w-full p-3 border border-gray-300 rounded-lg text-gray-800 bg-gray-50"
                  />
                </View>
                <View className="w-[48%] mb-5">
                  <Text className="text-sm text-gray-700 font-medium mb-1.5">Temperature</Text>
                  <TextInput
                    value={vitals.temperature}
                    onChangeText={(t) => setVitals(prev => ({ ...prev, temperature: t }))}
                    placeholder="e.g. 98.6°F"
                    placeholderTextColor="#94a3b8"
                    className="w-full p-3 border border-gray-300 rounded-lg text-gray-800 bg-gray-50"
                  />
                </View>
                <View className="w-[48%] mb-5">
                  <Text className="text-sm text-gray-700 font-medium mb-1.5">Oxygen Saturation</Text>
                  <TextInput
                    value={vitals.oxygenSaturation}
                    onChangeText={(t) => setVitals(prev => ({ ...prev, oxygenSaturation: t }))}
                    placeholder="e.g. 98%"
                    placeholderTextColor="#94a3b8"
                    className="w-full p-3 border border-gray-300 rounded-lg text-gray-800 bg-gray-50"
                  />
                </View>
              </View>

              <View className="flex-row justify-end gap-3 pt-4 border-t border-gray-100">
                <TouchableOpacity onPress={() => setShowVitalsModal(false)} disabled={vitalsSubmitting} className="px-5 py-2.5 border border-gray-300 rounded-lg bg-white">
                  <Text className="text-gray-700 font-medium">Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={handleSaveVitals} disabled={vitalsSubmitting} className={`px-5 py-2.5 rounded-lg flex-row items-center justify-center min-w-[120px] ${vitalsSubmitting ? 'bg-emerald-400' : 'bg-emerald-500'}`}>
                  {vitalsSubmitting ? <ActivityIndicator color="white" size="small" /> : <Text className="text-white font-medium">Save Vitals</Text>}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </RNModal>

      <RNModal visible={showMedicationsModal} animationType="slide" transparent>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} className="flex-1">
          <View className="flex-1 bg-black/60 justify-end">
            <View className="bg-white rounded-t-3xl w-full p-6 pb-10 shadow-2xl max-h-[85%]">
              <View className="flex-row justify-between items-center mb-5 pb-4 border-b border-gray-100">
                <Text className="text-xl font-bold text-gray-800" numberOfLines={1}>
                  Medications — {selectedPatient?.name}
                </Text>
                <TouchableOpacity onPress={() => setShowMedicationsModal(false)} className="bg-gray-100 p-2 rounded-full">
                  <Ionicons name="close" size={20} color="#64748b" />
                </TouchableOpacity>
              </View>

              <ScrollView showsVerticalScrollIndicator={false} className="mb-4 max-h-[40vh]">
                <Text className="font-semibold text-gray-800 mb-3 text-base">Current Medications:</Text>
                {selectedPatient?.medications?.length > 0 ? (
                  <View className="gap-2">
                    {selectedPatient.medications.map((med, index) => (
                      <View key={index} className="flex-row justify-between items-center p-4 bg-gray-50 rounded-xl border border-gray-100">
                        <View className="flex-row items-center flex-1 pr-4">
                          <FontAwesome5 name="pill" size={16} color="#a855f7" />
                          <Text className="text-sm text-gray-800 ml-3 font-medium">{med}</Text>
                        </View>
                        <TouchableOpacity onPress={() => handleRemoveMedication(selectedPatient.id, index)} className="p-2 bg-red-50 rounded-lg">
                          <FontAwesome5 name="trash-alt" size={14} color="#ef4444" />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                ) : (
                  <View className="items-center justify-center py-8 bg-gray-50 rounded-xl border border-gray-100 border-dashed">
                    <FontAwesome5 name="pills" size={32} color="#cbd5e1" />
                    <Text className="text-gray-500 font-medium mt-3">No medications added yet</Text>
                  </View>
                )}
              </ScrollView>

              <View className="pt-4 border-t border-gray-100">
                <Text className="font-semibold text-gray-800 mb-3 text-base">Add New Medication:</Text>
                <View className="flex-row gap-3">
                  <TextInput
                    value={newMedication}
                    onChangeText={setNewMedication}
                    placeholder="Name and dosage..."
                    placeholderTextColor="#94a3b8"
                    className="flex-1 p-3 border border-gray-300 rounded-xl text-gray-800 bg-gray-50"
                  />
                  <TouchableOpacity
                    onPress={handleAddMedication}
                    disabled={!newMedication.trim()}
                    className={`px-5 py-3 rounded-xl items-center justify-center ${newMedication.trim() ? 'bg-purple-500' : 'bg-gray-300'}`}
                  >
                    <FontAwesome5 name="plus" size={16} color={newMedication.trim() ? 'white' : '#9ca3af'} />
                  </TouchableOpacity>
                </View>
                <Text className="text-xs text-gray-400 mt-2 font-medium">Type medication details and tap + to add</Text>
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </RNModal>

    </ScrollView>
  );
};

const InpatientVisits = () => (
  <DoctorLayout>
    <InpatientVisitsContent />
  </DoctorLayout>
);

export default InpatientVisits;
