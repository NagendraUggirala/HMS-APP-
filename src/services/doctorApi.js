import { api } from './api';

/**
 * Doctor Appointment Tracking API Services
 */

export const getTodaysAppointmentTracking = () => {
  return api.get('/api/v1/doctor-appointment-tracking/appointments/today');
};

export const getAppointmentTrackingDetails = (appointmentRef) => {
  return api.get(`/api/v1/doctor-appointment-tracking/appointments/${appointmentRef}/tracking`);
};

export const getUpcomingAppointmentsTracking = (daysAhead = 7) => {
  return api.get(`/api/v1/doctor-appointment-tracking/appointments/upcoming?days_ahead=${daysAhead}`);
};

export const sendAppointmentNotification = (data) => {
  return api.post('/api/v1/doctor-appointment-tracking/notifications/send', data);
};

export const sendBulkAppointmentNotifications = (data) => {
  return api.post('/api/v1/doctor-appointment-tracking/notifications/bulk-send', data);
};

const cleanFilters = (filters) => {
  const clean = {};
  Object.keys(filters).forEach(key => {
    if (filters[key] !== '' && filters[key] !== null && filters[key] !== undefined) {
      clean[key] = filters[key];
    }
  });
  return clean;
};

export const getNotificationHistory = (filters = {}) => {
  const query = new URLSearchParams(cleanFilters(filters)).toString();
  return api.get(`/api/v1/doctor-appointment-tracking/notifications/history${query ? `?${query}` : ''}`);
};

export const updateAppointmentDelay = (appointmentRef, data) => {
  return api.post(`/api/v1/doctor-appointment-tracking/appointments/${appointmentRef}/delay`, data);
};

export const getTodaysAppointmentDelays = () => {
  return api.get('/api/v1/doctor-appointment-tracking/appointments/delays/today');
};

export const getCommunicationLog = (filters = {}) => {
  const query = new URLSearchParams(cleanFilters(filters)).toString();
  return api.get(`/api/v1/doctor-appointment-tracking/communication/log${query ? `?${query}` : ''}`);
};

export const createCommunicationLogEntry = (data) => {
  return api.post('/api/v1/doctor-appointment-tracking/communication/log', data);
};

export const getAppointmentMetricsSummary = (period = 'month') => {
  return api.get(`/api/v1/doctor-appointment-tracking/metrics/summary?period=${period}`);
};

export const doctorAppointmentErrorMessage = (error) => {
  return error?.message || 'An error occurred while processing the request.';
};

/**
 * Doctor Patient Records & Lookup API Services
 */

export const searchDoctorPatients = (params) => {
  const query = new URLSearchParams(cleanFilters(params)).toString();
  return api.get(`/api/v1/doctor/patients/search${query ? `?${query}` : ''}`);
};

export const advancedSearchDoctorPatients = (searchRequest, filters) => {
  return api.post('/api/v1/doctor/patients/advanced-search', { ...searchRequest, filters });
};

export const getDoctorAllMedicalRecords = (params) => {
  const query = new URLSearchParams(cleanFilters(params)).toString();
  return api.get(`/api/v1/doctor/medical-records/all${query ? `?${query}` : ''}`);
};

export const getDoctorPatientSummary = (patientRef) => {
  return api.get(`/api/v1/doctor/patients/${patientRef}/summary`);
};

export const getDoctorPatientMedicalRecords = (patientRef, params = {}) => {
  const query = new URLSearchParams(cleanFilters(params)).toString();
  return api.get(`/api/v1/doctor/patients/${patientRef}/medical-records${query ? `?${query}` : ''}`);
};

export const getDoctorPatientTimeline = (patientRef, params = {}) => {
  const query = new URLSearchParams(cleanFilters(params)).toString();
  return api.get(`/api/v1/doctor/patients/${patientRef}/timeline${query ? `?${query}` : ''}`);
};

export const getDoctorPatientCaseHistory = (patientRef, period = '1year') => {
  return api.get(`/api/v1/doctor/patients/${patientRef}/case-history?period=${period}`);
};

export const getDoctorPatientClinicalAlerts = (patientRef, activeOnly = true) => {
  return api.get(`/api/v1/doctor/patients/${patientRef}/clinical-alerts?active_only=${activeOnly}`);
};

export const getDoctorPatientDocuments = (patientRef) => {
  return api.get(`/api/v1/doctor/patients/${patientRef}/documents`);
};

/**
 * Doctor Lab Results API Services
 */

export const getDoctorLabResults = async (filters = {}) => {
  try {
    const response = await api.get('/api/v1/doctor/lab-results', { params: filters });
    return response.data;
  } catch (error) {
    // Silently throw so the UI fallback handles it without triggering RedBox
    throw error;
  }
};

export const reviewDoctorLabResult = async (resultId, data) => {
  try {
    const response = await api.post(`/api/v1/doctor/lab-results/${resultId}/review`, data);
    return response.data;
  } catch (error) {
    // Silently throw
    throw error;
  }
};

/**
 * Simple Prescription API Services
 */

// Medicine search for doctors
export const searchMedicines = async (query, limit = 20) => {
  try {
    const response = await api.get('/api/v1/simple-prescription/doctor/medicines/search', {
      params: { query, limit }
    });
    return response.data;
  } catch (error) {
    console.error('Error searching medicines:', error);
    throw error;
  }
};

// Create new prescription
export const createPrescription = async (prescriptionData) => {
  try {
    const response = await api.post('/api/v1/simple-prescription/doctor/prescriptions/create', prescriptionData);
    return response.data;
  } catch (error) {
    console.error('Error creating prescription:', error);
    throw error;
  }
};

// Get doctor's prescriptions
export const getDoctorPrescriptions = async (filters = {}) => {
  try {
    const response = await api.get('/api/v1/simple-prescription/doctor/prescriptions', {
      params: filters
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching doctor prescriptions:', error);
    throw error;
  }
};

// Get pharmacist prescriptions
export const getPharmacistPrescriptions = async (filters = {}) => {
  try {
    const response = await api.get('/api/v1/simple-prescription/pharmacist/prescriptions', {
      params: filters
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching pharmacist prescriptions:', error);
    throw error;
  }
};

// Get patient prescriptions
export const getPatientPrescriptions = async () => {
  try {
    const response = await api.get('/api/v1/simple-prescription/patient/prescriptions');
    return response.data;
  } catch (error) {
    console.error('Error fetching patient prescriptions:', error);
    throw error;
  }
};

// Get prescription details
export const getPrescriptionDetails = async (prescriptionId) => {
  try {
    const response = await api.get(`/api/v1/simple-prescription/prescriptions/${prescriptionId}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching prescription details:', error);
    throw error;
  }
};

// Dispense prescription
export const dispensePrescription = async (prescriptionId, notes = null) => {
  try {
    const response = await api.post(`/api/v1/simple-prescription/pharmacist/prescriptions/${prescriptionId}/dispense`, 
      notes ? { notes } : {}
    );
    return response.data;
  } catch (error) {
    console.error('Error dispensing prescription:', error);
    throw error;
  }
};

// Download prescription PDF
export const downloadPrescriptionPDF = async (prescriptionId) => {
  try {
    const response = await api.get(`/api/v1/simple-prescription/prescriptions/${prescriptionId}/pdf`, {
      responseType: 'blob'
    });
    
    return response.data;
  } catch (error) {
    console.error('Error downloading prescription PDF:', error);
    throw error;
  }
};

/**
 * Doctor Treatment Plans API Services
 */
export const getDoctorTreatmentPlans = async (filters = {}) => {
  return await api.get('/api/v1/doctor/treatment-plans', { params: filters });
};

export const getDoctorTreatmentPlanDetails = async (planId) => {
  return await api.get(`/api/v1/doctor/treatment-plans/${planId}`);
};

export const getDoctorTreatmentPlanStatus = async (planId) => {
  return await api.get(`/api/v1/doctor/treatment-plans/${planId}/status`);
};

export const getDoctorTreatmentPlanOutcome = async (planId) => {
  return await api.get(`/api/v1/doctor/treatment-plans/${planId}/outcome`);
};

export const createDoctorTreatmentPlan = async (data) => {
  return await api.post('/api/v1/doctor/treatment-plans', data);
};

export const updateDoctorTreatmentPlan = async (planId, data) => {
  return await api.patch(`/api/v1/doctor/treatment-plans/${planId}`, data);
};

export const updateDoctorTreatmentPlanProgress = async (planId, data) => {
  return await api.post(`/api/v1/doctor/treatment-plans/${planId}/progress`, data);
};

export const recordDoctorTreatmentPlanOutcome = async (planId, data) => {
  return await api.post(`/api/v1/doctor/treatment-plans/${planId}/outcome`, data);
};

export const getDoctorTreatmentPlanTemplates = async (filters = {}) => {
  return await api.get('/api/v1/doctor/treatment-plans/templates', { params: filters });
};

export const createDoctorTreatmentPlanFromTemplate = async (data) => {
  return await api.post('/api/v1/doctor/treatment-plans/templates/create', data);
};

export const getDoctorTreatmentPlanAnalytics = async (filters = {}) => {
  return await api.get('/api/v1/doctor/treatment-plans/analytics', { params: filters });
};

export const cleanupDoctorTreatmentPlanDates = async () => {
  return await api.post('/api/v1/doctor/treatment-plans/cleanup-dates');
};

/**
 * Doctor Inpatient Visits API Services
 */
export const getDoctorInpatientVisits = async (activeOnly = false) => {
  return await api.get(`/api/v1/doctor/inpatient-visits?active_only=${activeOnly}`);
};

export const updateDoctorInpatientVitals = async (admissionId, data) => {
  return await api.post(`/api/v1/doctor/inpatient-visits/${admissionId}/vitals`, data);
};

/**
 * Doctor Messaging API Services
 */
export const getDoctorMessages = async ({ limit = 100, unreadOnly = false }) => {
  return await api.get(`/api/v1/doctor/messages?limit=${limit}&unread_only=${unreadOnly}`);
};

export const sendDoctorMessage = async (data) => {
  return await api.post(`/api/v1/doctor/messages/send`, data);
};

export const markDoctorMessageRead = async ({ source, messageId }) => {
  return await api.post(`/api/v1/doctor/messages/read`, { source, messageId });
};
