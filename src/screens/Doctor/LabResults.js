import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, TextInput,
  ActivityIndicator, Modal, Alert
} from 'react-native';
import { Ionicons, FontAwesome5 } from "@expo/vector-icons";
import DoctorLayout from "./DoctorLayout";
import {
  getDoctorLabResults,
  reviewDoctorLabResult,
  doctorAppointmentErrorMessage
} from '../../services/doctorApi';

const DataTable = ({ columns, data, selectedRows, toggleRow }) => {
  return (
    <View className="bg-white rounded-xl shadow-sm border border-gray-200 mb-6 overflow-hidden mt-4">
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View>
          {/* Table Header */}
          <View className="flex-row bg-gray-50 border-b border-gray-200 py-3 px-4 items-center">
            {columns.map((col, idx) => (
              <View key={idx} className={`${col.width || 'w-32'} mr-4`}>
                {col.renderHeader ? col.renderHeader() : (
                  <Text className="font-bold text-gray-700 text-sm">
                    {col.title}
                  </Text>
                )}
              </View>
            ))}
          </View>
          
          {/* Table Body */}
          {data.length === 0 ? (
            <View className="py-8 items-center justify-center w-[800px]">
              <Text className="text-gray-500">No data available</Text>
            </View>
          ) : (
            data.map((row, rowIndex) => (
              <View key={rowIndex} className={`flex-row border-b border-gray-100 py-3 px-4 items-center ${selectedRows?.includes(row.id) ? 'bg-blue-50' : 'bg-white'}`}>
                {columns.map((col, colIndex) => (
                  <View key={colIndex} className={`${col.width || 'w-32'} mr-4 justify-center`}>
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

const LabResultsContent = () => {
  const [loading, setLoading] = useState(true);
  const [labResults, setLabResults] = useState([]);
  const [selectedLab, setSelectedLab] = useState(null);
  const [modalType, setModalType] = useState(null);
  const [reviewNotes, setReviewNotes] = useState('');
  const [severity, setSeverity] = useState('normal');
  const [reviewStatus, setReviewStatus] = useState('reviewed');
  
  // Bulk review states
  const [selectedReports, setSelectedReports] = useState([]);
  const [isBulkReviewModalOpen, setIsBulkReviewModalOpen] = useState(false);
  const [bulkAction, setBulkAction] = useState('');
  const [bulkReviewNotes, setBulkReviewNotes] = useState('');
  const [isSelectAll, setIsSelectAll] = useState(false);

  useEffect(() => {
    loadLabResults();
  }, []);

  const loadLabResults = async () => {
    try {
      setLoading(true);
      const data = await getDoctorLabResults();
      setLabResults(data?.data || data || []);
    } catch (error) {
      console.warn('Could not load lab results:', error.message || 'API request failed');
    } finally {
      setLoading(false);
    }
  };

  const handleAction = (lab, action) => {
    setSelectedLab(lab);
    setModalType(action);
    setReviewNotes(lab.notes || '');
    setSeverity(lab.status === 'Critical' ? 'critical' : 'normal');
    setReviewStatus('reviewed');
  };

  const closeModal = () => {
    setSelectedLab(null);
    setModalType(null);
    setReviewNotes('');
    setSeverity('normal');
    setReviewStatus('reviewed');
  };

  const handleDownload = () => {
    Alert.alert('Download', `Downloading ${selectedLab.test} report for ${selectedLab.patient}`);
    closeModal();
  };

  const handleReviewSubmit = async () => {
    if (!reviewNotes.trim()) {
      Alert.alert('Validation Error', 'Please add review notes before submitting');
      return;
    }

    try {
      await reviewDoctorLabResult(selectedLab.id, {
        review_status: reviewStatus === 'reviewed' ? 'REVIEWED' : reviewStatus.toUpperCase(),
        review_notes: reviewNotes,
        severity_assessment: severity.toUpperCase()
      });

      Alert.alert('Success', 'Lab report reviewed successfully!');
      loadLabResults();
      closeModal();
    } catch (error) {
      console.error('Error submitting review:', error);
      // fallback for local state if API fails for mock data
      setLabResults(prev => prev.map(l => l.id === selectedLab.id ? { ...l, status: 'Reviewed', notes: reviewNotes } : l));
      Alert.alert('Success', 'Lab report reviewed successfully! (Local Update)');
      closeModal();
    }
  };

  const toggleSelectReport = (reportId) => {
    setSelectedReports(prev => {
      if (prev.includes(reportId)) {
        return prev.filter(id => id !== reportId);
      } else {
        return [...prev, reportId];
      }
    });
  };

  const handleSelectAll = () => {
    const pendingReports = labResults.filter(lab => lab.status !== 'Reviewed');
    if (isSelectAll) {
      setSelectedReports([]);
    } else {
      setSelectedReports(pendingReports.map(report => report.id));
    }
    setIsSelectAll(!isSelectAll);
  };

  const openBulkReviewModal = (action) => {
    if (selectedReports.length === 0) {
      Alert.alert('Error', 'Please select at least one report for bulk action');
      return;
    }
    setBulkAction(action);
    setBulkReviewNotes('');
    setIsBulkReviewModalOpen(true);
  };

  const closeBulkReviewModal = () => {
    setIsBulkReviewModalOpen(false);
    setBulkAction('');
    setBulkReviewNotes('');
  };

  const handleBulkAction = () => {
    if (!bulkAction) return;

    const selectedCount = selectedReports.length;
    
    setLabResults(prev => prev.map(lab => {
      if (selectedReports.includes(lab.id)) {
        let newStatus = lab.status;
        let notes = lab.notes;
        
        if (bulkAction === 'markReviewed') {
          newStatus = 'Reviewed';
          notes = bulkReviewNotes || 'Bulk reviewed by Dr. Current User';
        } else if (bulkAction === 'markCritical') {
          newStatus = 'Critical';
          notes = bulkReviewNotes || 'Marked as critical in bulk review';
        } else if (bulkAction === 'assignToSpecialist') {
          notes = bulkReviewNotes || 'Referred to specialist for further evaluation';
        }
        
        return {
          ...lab,
          status: newStatus,
          reviewedBy: 'Dr. Current User',
          reviewDate: new Date().toISOString().split('T')[0],
          notes: notes
        };
      }
      return lab;
    }));

    Alert.alert('Success', `${selectedCount} report(s) ${getBulkActionText(bulkAction)} successfully!`);
    setSelectedReports([]);
    setIsSelectAll(false);
    closeBulkReviewModal();
  };

  const getBulkActionText = (action) => {
    switch(action) {
      case 'markReviewed': return 'marked as reviewed';
      case 'markCritical': return 'marked as critical';
      case 'assignToSpecialist': return 'assigned to specialist';
      default: return 'updated';
    }
  };

  const handleExportList = (format) => {
    const pendingReports = labResults.filter(lab => lab.status !== 'Reviewed');
    if (pendingReports.length === 0) {
      Alert.alert('Export', 'No pending reports to export');
      return;
    }
    Alert.alert('Exporting', `Exporting to ${format.toUpperCase()} format is not fully supported in React Native natively without external libraries, but integration can be done here.`);
  };

  const renderModalContent = () => {
    if (!selectedLab) return null;

    if (modalType === 'download') {
      return (
        <View className="p-4">
          <Text className="text-lg font-bold text-gray-800 mb-4">Download Lab Report</Text>
          <Text className="text-gray-600 mb-6">Are you sure you want to download the {selectedLab.test} report for {selectedLab.patient}?</Text>
          <View className="flex-row gap-3 justify-end">
            <TouchableOpacity onPress={closeModal} className="px-4 py-2 border border-gray-300 rounded-lg">
              <Text className="text-gray-700 font-bold">Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleDownload} className="px-4 py-2 bg-green-600 rounded-lg">
              <Text className="text-white font-bold">Download</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    if (modalType === 'review') {
      return (
        <ScrollView className="p-4">
          <View className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4 flex-row justify-between items-start">
            <View className="flex-1">
              <Text className="text-xl font-bold text-blue-800 flex-row items-center">
                <FontAwesome5 name="microscope" size={18} color="#1e40af" /> Lab Report Review
              </Text>
              <Text className="text-blue-600 text-sm mt-1">Review and validate laboratory results</Text>
            </View>
            <View className={`px-3 py-1 rounded-full border ${
              selectedLab.status === 'Critical' ? 'bg-red-100 border-red-200' :
              selectedLab.status === 'Reviewed' ? 'bg-green-100 border-green-200' :
              'bg-yellow-100 border-yellow-200'
            }`}>
              <Text className={`text-xs font-bold ${
                selectedLab.status === 'Critical' ? 'text-red-800' :
                selectedLab.status === 'Reviewed' ? 'text-green-800' :
                'text-yellow-800'
              }`}>{selectedLab.status}</Text>
            </View>
          </View>

          <View className="flex-row flex-wrap gap-4 mb-4">
            <View className="flex-1 min-w-[250px] bg-gray-50 p-4 rounded-lg border border-gray-200">
              <Text className="font-bold text-gray-700 mb-3">Patient Information</Text>
              <View className="flex-row justify-between mb-1"><Text className="text-gray-500">Name:</Text><Text className="font-medium text-gray-800">{selectedLab.patient}</Text></View>
              <View className="flex-row justify-between mb-1"><Text className="text-gray-500">ID:</Text><Text className="font-medium text-gray-800">{selectedLab.patientId}</Text></View>
              <View className="flex-row justify-between"><Text className="text-gray-500">Age/Gender:</Text><Text className="font-medium text-gray-800">{selectedLab.age}, {selectedLab.gender}</Text></View>
            </View>
            <View className="flex-1 min-w-[250px] bg-gray-50 p-4 rounded-lg border border-gray-200">
              <Text className="font-bold text-gray-700 mb-3">Test Information</Text>
              <View className="flex-row justify-between mb-1"><Text className="text-gray-500">Test:</Text><Text className="font-medium text-gray-800">{selectedLab.test}</Text></View>
              <View className="flex-row justify-between mb-1"><Text className="text-gray-500">Code:</Text><Text className="font-medium text-gray-800">{selectedLab.testCode}</Text></View>
              <View className="flex-row justify-between"><Text className="text-gray-500">Date:</Text><Text className="font-medium text-gray-800">{selectedLab.date} • {selectedLab.time}</Text></View>
            </View>
          </View>

          <View className="border border-gray-200 rounded-lg overflow-hidden mb-4">
            <View className="bg-gray-100 flex-row px-4 py-2 border-b border-gray-200">
              <Text className="flex-1 font-bold text-gray-700">Parameter</Text>
              <Text className="flex-1 font-bold text-gray-700">Result</Text>
              <Text className="flex-1 font-bold text-gray-700">Range</Text>
            </View>
            {selectedLab.result && Object.entries(selectedLab.result).map(([key, value], i) => (
              <View key={i} className="flex-row px-4 py-3 border-b border-gray-100 bg-white items-center">
                <Text className="flex-1 text-gray-800 capitalize">{key.replace(/([A-Z])/g, ' $1')}</Text>
                <Text className={`flex-1 font-bold ${String(value).includes('Critical') ? 'text-red-600' : String(value).includes('Elevated') ? 'text-yellow-600' : 'text-blue-600'}`}>
                  {value}
                </Text>
                <Text className="flex-1 text-gray-500">{selectedLab.referenceRange?.[key] || 'N/A'}</Text>
              </View>
            ))}
          </View>

          <View className="bg-gray-50 p-4 rounded-lg border border-gray-200 mb-4">
            <Text className="font-bold text-gray-700 mb-2">Severity Assessment</Text>
            <View className="flex-row flex-wrap gap-2">
              {['normal', 'mild', 'moderate', 'critical', 'urgent'].map(level => (
                <TouchableOpacity
                  key={level}
                  onPress={() => setSeverity(level)}
                  className={`px-3 py-2 rounded-lg border ${severity === level ? 'bg-blue-100 border-blue-400' : 'bg-white border-gray-300'}`}
                >
                  <Text className={`text-sm capitalize ${severity === level ? 'text-blue-800 font-bold' : 'text-gray-600'}`}>{level}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View className="mb-6">
            <Text className="font-bold text-gray-700 mb-2">Review Notes *</Text>
            <TextInput
              multiline
              numberOfLines={4}
              value={reviewNotes}
              onChangeText={setReviewNotes}
              className="w-full border border-gray-300 rounded-lg px-4 py-3 bg-white text-gray-800"
              textAlignVertical="top"
              placeholder="Enter review notes here..."
            />
          </View>

          <View className="flex-row gap-3 justify-end pt-4 border-t border-gray-200 mb-10">
            <TouchableOpacity onPress={closeModal} className="px-5 py-2 border border-gray-300 rounded-lg bg-gray-50">
              <Text className="font-bold text-gray-700">Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleReviewSubmit} className="px-5 py-2 bg-blue-600 rounded-lg">
              <Text className="font-bold text-white">Submit Review</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      );
    }

    if (modalType === 'markReviewed') {
      return (
        <View className="p-4">
          <Text className="text-lg font-bold text-gray-800 mb-4">Mark as Reviewed</Text>
          <Text className="text-gray-600 mb-6">Mark {selectedLab.test} for {selectedLab.patient} as reviewed?</Text>
          <View className="flex-row gap-3 justify-end">
            <TouchableOpacity onPress={closeModal} className="px-4 py-2 border border-gray-300 rounded-lg">
              <Text className="font-bold text-gray-700">Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={async () => {
              try {
                await reviewDoctorLabResult(selectedLab.id, {
                  review_status: 'REVIEWED',
                  review_notes: 'Marked as reviewed via quick action',
                  severity_assessment: (selectedLab.severity || 'normal').toUpperCase()
                });
                Alert.alert('Success', `Marked ${selectedLab.test} as reviewed`);
                loadLabResults();
                closeModal();
              } catch (error) {
                console.error('Error marking as reviewed:', error);
                setLabResults(prev => prev.map(l => l.id === selectedLab.id ? { ...l, status: 'Reviewed' } : l));
                Alert.alert('Success', `Marked ${selectedLab.test} as reviewed (Local)`);
                closeModal();
              }
            }} className="px-4 py-2 bg-purple-600 rounded-lg">
              <Text className="font-bold text-white">Mark Reviewed</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }
    return null;
  };

  const columns = [
    {
      key: 'selection',
      width: 'w-10',
      renderHeader: () => (
        <TouchableOpacity onPress={handleSelectAll}>
          <Ionicons name={isSelectAll ? 'checkbox' : 'square-outline'} size={20} color={isSelectAll ? '#2563eb' : '#9ca3af'} />
        </TouchableOpacity>
      ),
      render: (_, row) => (
        row.status !== 'Reviewed' ? (
          <TouchableOpacity onPress={() => toggleSelectReport(row.id)}>
            <Ionicons name={selectedReports.includes(row.id) ? 'checkbox' : 'square-outline'} size={20} color={selectedReports.includes(row.id) ? '#2563eb' : '#9ca3af'} />
          </TouchableOpacity>
        ) : <View className="w-5" />
      )
    },
    { key: 'test', title: 'Test', width: 'w-48', render: (val) => <Text className="font-bold text-gray-800">{val}</Text> },
    { key: 'patient', title: 'Patient', width: 'w-40' },
    { key: 'date', title: 'Date', width: 'w-24' },
    { 
      key: 'result', 
      title: 'Result Summary', 
      width: 'w-48',
      render: (value) => (
        <Text className={`text-sm font-medium ${
          typeof value === 'object' ? 'text-gray-600' :
          String(value).includes('Normal') ? 'text-green-600' :
          String(value).includes('Elevated') ? 'text-red-600' :
          'text-blue-600'
        }`} numberOfLines={1}>
          {typeof value === 'object' ? Object.values(value)[0] : value}
        </Text>
      )
    },
    { 
      key: 'status', 
      title: 'Status', 
      width: 'w-32',
      render: (value) => (
        <View className={`px-2 py-1 rounded-full self-start border ${
          value === 'Reviewed' ? 'bg-green-100 border-green-200' :
          value === 'Critical' ? 'bg-red-100 border-red-200' :
          'bg-yellow-100 border-yellow-200'
        }`}>
          <Text className={`text-xs font-bold ${
            value === 'Reviewed' ? 'text-green-800' :
            value === 'Critical' ? 'text-red-800' :
            'text-yellow-800'
          }`}>{value}</Text>
        </View>
      )
    },
    {
      key: 'actions',
      title: 'Actions',
      width: 'w-32',
      render: (_, row) => (
        <View className="flex-row gap-2">
          <TouchableOpacity onPress={() => handleAction(row, 'review')} className="bg-blue-100 p-2 rounded-lg">
            <Ionicons name="eye" size={16} color="#2563eb" />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => handleAction(row, 'download')} className="bg-gray-100 border border-gray-200 p-2 rounded-lg">
            <Ionicons name="download" size={16} color="#4b5563" />
          </TouchableOpacity>
        </View>
      )
    }
  ];

  if (loading) return <ActivityIndicator size="large" color="#2563eb" style={{ flex: 1, justifyContent: 'center' }} />;

  return (
    <View className="flex-1 bg-[#F8FAFC]">
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 16 }}>
        <View className="mb-6">
          <Text className="text-3xl font-black text-gray-800 mb-1">Laboratory Results Management</Text>
          <Text className="text-gray-500 font-medium">Review, validate, and manage patient laboratory test results</Text>
        </View>

        {/* Stats Overview */}
        <View className="flex-row flex-wrap justify-between mb-6">
          <View className="bg-blue-600 rounded-2xl p-4 w-[48%] mb-4 shadow-sm">
            <View className="flex-row items-center mb-2">
              <View className="bg-white/20 p-2 rounded-lg mr-2"><FontAwesome5 name="file-medical" size={16} color="#fff" /></View>
              <Text className="text-white text-2xl font-bold">{labResults.length}</Text>
            </View>
            <Text className="text-blue-100 font-medium text-xs">Total Reports</Text>
          </View>

          <View className="bg-yellow-500 rounded-2xl p-4 w-[48%] mb-4 shadow-sm">
            <View className="flex-row items-center mb-2">
              <View className="bg-white/20 p-2 rounded-lg mr-2"><FontAwesome5 name="clock" size={16} color="#fff" /></View>
              <Text className="text-white text-2xl font-bold">{labResults.filter(l => l.status === 'Pending Review' || l.status === 'Ready').length}</Text>
            </View>
            <Text className="text-yellow-100 font-medium text-xs">Pending Review</Text>
          </View>

          <View className="bg-red-500 rounded-2xl p-4 w-[48%] shadow-sm">
            <View className="flex-row items-center mb-2">
              <View className="bg-white/20 p-2 rounded-lg mr-2"><FontAwesome5 name="exclamation-triangle" size={14} color="#fff" /></View>
              <Text className="text-white text-2xl font-bold">{labResults.filter(l => l.status === 'Critical').length}</Text>
            </View>
            <Text className="text-red-100 font-medium text-xs">Critical Results</Text>
          </View>

          <View className="bg-emerald-500 rounded-2xl p-4 w-[48%] shadow-sm">
            <View className="flex-row items-center mb-2">
              <View className="bg-white/20 p-2 rounded-lg mr-2"><FontAwesome5 name="check-circle" size={16} color="#fff" /></View>
              <Text className="text-white text-2xl font-bold">{labResults.filter(l => l.status === 'Reviewed').length}</Text>
            </View>
            <Text className="text-emerald-100 font-medium text-xs">Reviewed</Text>
          </View>
        </View>

        {/* Recent Lab Results Cards */}
        <View className="mb-8">
          <View className="flex-row justify-between items-center mb-4">
            <Text className="text-xl font-bold text-gray-800">Recent Lab Results</Text>
            <TouchableOpacity onPress={loadLabResults} className="flex-row items-center px-3 py-1 bg-blue-50 rounded-lg">
              <Ionicons name="refresh" size={16} color="#2563eb" />
              <Text className="text-blue-700 font-bold ml-1">Refresh</Text>
            </TouchableOpacity>
          </View>
          
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="pb-4">
            <View className="flex-row gap-4">
              {labResults.map((lab) => (
                <View key={lab.id} className="bg-white p-5 border border-gray-200 rounded-2xl shadow-sm w-72">
                  <View className="flex-row justify-between items-start mb-4">
                    <View className="flex-1 pr-2">
                      <Text className="font-bold text-blue-800 text-lg">{lab.test}</Text>
                      <Text className="text-xs text-gray-500 font-medium">{lab.testCode}</Text>
                    </View>
                    <View className={`px-2 py-1 rounded-md border ${
                      lab.status === 'Reviewed' ? 'bg-green-100 border-green-200' :
                      lab.status === 'Critical' ? 'bg-red-100 border-red-200' : 'bg-yellow-100 border-yellow-200'
                    }`}>
                      <Text className={`text-[10px] font-bold uppercase ${
                        lab.status === 'Reviewed' ? 'text-green-800' :
                        lab.status === 'Critical' ? 'text-red-800' : 'text-yellow-800'
                      }`}>{lab.status}</Text>
                    </View>
                  </View>
                  
                  <View className="space-y-2 mb-5">
                    <View className="flex-row items-center"><Ionicons name="person" size={14} color="#9ca3af" className="w-5" /><Text className="text-gray-700 ml-2 font-medium">{lab.patient}</Text></View>
                    <View className="flex-row items-center"><Ionicons name="calendar" size={14} color="#9ca3af" className="w-5" /><Text className="text-gray-500 ml-2 text-sm">{lab.date} • {lab.time}</Text></View>
                    <View className="flex-row items-center"><FontAwesome5 name="hospital" size={12} color="#9ca3af" className="w-5" /><Text className="text-gray-500 ml-2 text-sm">{lab.lab}</Text></View>
                  </View>

                  <View className="flex-row gap-2 border-t border-gray-100 pt-4">
                    <TouchableOpacity onPress={() => handleAction(lab, 'review')} className="flex-1 bg-blue-600 py-2 rounded-lg flex-row items-center justify-center">
                      <Ionicons name="eye" size={16} color="#fff" />
                      <Text className="text-white font-bold ml-1 text-sm">Review</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => handleAction(lab, 'download')} className="px-3 py-2 border border-gray-200 bg-gray-50 rounded-lg justify-center">
                      <Ionicons name="download" size={18} color="#4b5563" />
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
          </ScrollView>
        </View>

        {/* Pending Reviews Table */}
        <View className="bg-white p-5 border border-gray-200 rounded-2xl shadow-sm mb-10">
          <View className="flex-row justify-between flex-wrap gap-4 items-center mb-2">
            <View>
              <Text className="text-xl font-bold text-gray-800">Pending Reviews</Text>
              <Text className="text-gray-500 text-sm">{selectedReports.length > 0 ? `${selectedReports.length} report(s) selected` : "Results requiring medical review"}</Text>
            </View>

            <View className="flex-row flex-wrap gap-2 items-center">
              {selectedReports.length > 0 ? (
                <>
                  <TouchableOpacity onPress={() => setSelectedReports([])} className="px-3 py-2 bg-gray-100 rounded-lg">
                    <Text className="text-gray-600 font-bold text-sm">Clear</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => openBulkReviewModal('markReviewed')} className="px-3 py-2 bg-green-100 rounded-lg flex-row items-center">
                    <Ionicons name="checkmark" size={16} color="#15803d" />
                    <Text className="text-green-800 font-bold text-sm ml-1">Reviewed</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => openBulkReviewModal('markCritical')} className="px-3 py-2 bg-red-100 rounded-lg flex-row items-center">
                    <Ionicons name="warning" size={16} color="#b91c1c" />
                    <Text className="text-red-800 font-bold text-sm ml-1">Critical</Text>
                  </TouchableOpacity>
                </>
              ) : (
                <TouchableOpacity onPress={handleSelectAll} className="px-3 py-2 border border-blue-200 bg-blue-50 rounded-lg flex-row items-center">
                  <Ionicons name={isSelectAll ? 'checkbox' : 'square-outline'} size={16} color="#2563eb" />
                  <Text className="text-blue-700 font-bold text-sm ml-1">{isSelectAll ? 'Deselect All' : 'Select All'}</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity onPress={() => openBulkReviewModal('assignToSpecialist')} className="px-4 py-2 bg-blue-600 rounded-lg flex-row items-center shadow-sm">
                <Ionicons name="people" size={16} color="#fff" />
                <Text className="text-white font-bold text-sm ml-1">Bulk Review</Text>
              </TouchableOpacity>
            </View>
          </View>

          <DataTable 
            columns={columns} 
            data={labResults.filter(lab => lab.status !== 'Reviewed')} 
            selectedRows={selectedReports}
            toggleRow={toggleSelectReport}
          />
        </View>
      </ScrollView>

      {/* Single Report Modal */}
      <Modal visible={!!modalType && modalType !== 'markReviewed'} animationType="slide" presentationStyle="formSheet">
        <View className="flex-1 bg-white">
          <View className="flex-row justify-between items-center p-4 border-b border-gray-200">
            <Text className="text-lg font-bold text-gray-800">{modalType === 'review' ? 'Review Report' : selectedLab?.test}</Text>
            <TouchableOpacity onPress={closeModal}>
              <Ionicons name="close" size={24} color="#6b7280" />
            </TouchableOpacity>
          </View>
          {renderModalContent()}
        </View>
      </Modal>

      {/* Bulk Review Modal */}
      <Modal visible={isBulkReviewModalOpen} animationType="fade" transparent={true}>
        <View className="flex-1 bg-black/50 justify-center items-center p-4">
          <View className="bg-white rounded-2xl w-full max-w-md p-6">
            <View className="flex-row justify-between items-center mb-4">
              <Text className="text-lg font-bold text-gray-800">Bulk Review Action</Text>
              <TouchableOpacity onPress={closeBulkReviewModal}>
                <Ionicons name="close" size={24} color="#6b7280" />
              </TouchableOpacity>
            </View>
            
            <View className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-4 flex-row items-center">
              <Ionicons name="people" size={24} color="#3b82f6" />
              <View className="ml-3">
                <Text className="font-bold text-blue-900">Action: <Text className="capitalize">{getBulkActionText(bulkAction)}</Text></Text>
                <Text className="text-sm text-blue-700">Applying to {selectedReports.length} report(s)</Text>
              </View>
            </View>

            <View className="mb-6">
              <Text className="font-bold text-gray-700 mb-2">Bulk Notes (Optional)</Text>
              <TextInput
                multiline
                numberOfLines={3}
                value={bulkReviewNotes}
                onChangeText={setBulkReviewNotes}
                placeholder="Add notes that will apply to all selected reports..."
                className="w-full border border-gray-300 rounded-lg px-4 py-3 bg-gray-50 text-gray-800"
                textAlignVertical="top"
              />
              <Text className="text-xs text-gray-500 mt-2">These notes will be added to each selected report.</Text>
            </View>

            <View className="flex-row gap-3">
              <TouchableOpacity onPress={closeBulkReviewModal} className="flex-1 py-3 border border-gray-300 rounded-xl items-center">
                <Text className="font-bold text-gray-700">Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleBulkAction} className="flex-1 py-3 bg-blue-600 rounded-xl items-center">
                <Text className="font-bold text-white">Apply</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

    </View>
  );
};

export default function LabResults() {
  return (
    <DoctorLayout>
      <LabResultsContent />
    </DoctorLayout>
  );
}
