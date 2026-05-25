
import React, { useState, useEffect } from 'react';
import { 
  View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, 
  Image, ActivityIndicator, Alert
} from 'react-native';
// Assuming you have an api wrapper for React Native
import { apiFetch } from '../../../../services/apiClient';
import { DOCTOR_PROFILE, DOCTOR_PROFILE_UPDATE } from '../../../../config/api';

const DEFAULT_AVATAR = "https://images.unsplash.com/photo-1594824436998-d40d9cb115dd?q=80&w=2690&auto=format&fit=crop";

const DoctorProfile = ({ navigation }) => { // using navigation instead of window.history.back
  // ------------- PROFILE STATE -------------
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [loading, setLoading] = useState(false);
  const [profile, setProfile] = useState({
    name: "",
    title: "",
    gender: "",
    email: "",
    phone: "",
    address: "",
    experience: "",
    education: "",
    avatar: "",
    // API fields
    user_id: "",
    doctor_profile_id: "",
    hospital_id: "",
    staff_id: "",
    status: "",
    email_verified: false,
    phone_verified: false,
    timezone: "",
    language: "",
    joining_date: "",
    shift_timing: "",
    department_name: "",
    specialization: "",
    consultation_fee: 0,
    emergency_contact: "",
    doctor_experience_years: 0,
    medical_license_number: "",
    designation: "",
    qualifications: [],
    certifications: [],
    medical_associations: [],
    follow_up_fee: null,
    consultation_type: null,
    availability_time: null,
    is_available_for_emergency: false,
    is_accepting_new_patients: true,
    languages_spoken: [],
    bio: null
  });

  // Statistics state
  const [stats, setStats] = useState({
    totalPatients: 0,
    surgeries: 0,
    reviews: 0
  });

  // Today's Patients state
  const [patients, setPatients] = useState([]);

  // Fetch doctor profile data and related metrics
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        // 1. Fetch Profile info
        const response = await apiFetch(DOCTOR_PROFILE);
        if (response && response.ok) {
          const data = await response.json();
          setProfile(prev => ({
            ...prev,
            name: `${data.first_name || ''} ${data.middle_name || ''} ${data.last_name || ''}`.trim() || 'Not specified',
            title: data.designation || data.specialization || 'Not specified',
            gender: data.gender || 'Not specified',
            email: data.email || 'Not specified',
            phone: data.phone || 'Not specified',
            address: data.user_metadata?.address || 'Not specified',
            experience: data.experience_years || data.doctor_experience_years ? `${data.experience_years || data.doctor_experience_years}+ Years` : 'Not specified',
            avatar: data.avatar_url || '',
            // API fields
            user_id: data.user_id || '',
            doctor_profile_id: data.doctor_profile_id || '',
            hospital_id: data.hospital_id || '',
            staff_id: data.staff_id || '',
            status: data.status || '',
            email_verified: data.email_verified || false,
            phone_verified: data.phone_verified || false,
            timezone: data.timezone || '',
            language: data.language || '',
            joining_date: data.user_metadata?.joining_date || '',
            shift_timing: data.user_metadata?.shift_timing || '',
            department_name: data.department || data.user_metadata?.department_name || '',
            specialization: data.specialization || data.user_metadata?.specialization || '',
            consultation_fee: data.consultation_fee || 0,
            emergency_contact: data.user_metadata?.emergency_contact || '',
            doctor_experience_years: data.doctor_experience_years || data.experience_years || 0,
            medical_license_number: data.medical_license_number || '',
            designation: data.designation || '',
            qualifications: data.qualifications || [],
            certifications: data.certifications || [],
            medical_associations: data.medical_associations || [],
            follow_up_fee: data.follow_up_fee || null,
            consultation_type: data.consultation_type || null,
            availability_time: data.availability_time || null,
            is_available_for_emergency: data.is_available_for_emergency || false,
            is_accepting_new_patients: data.is_accepting_new_patients || true,
            languages_spoken: data.languages_spoken || [],
            bio: data.bio || null
          }));
        }

        // 2. Fetch Dashboard Overview Statistics
        const overviewRes = await apiFetch('/api/v1/doctor-dashboard/overview');
        if (overviewRes && overviewRes.ok) {
          const overviewData = await overviewRes.json();
          const apiData = overviewData.data || overviewData || {};
          const statsObj = apiData.statistics || {};
          setStats({
            totalPatients: statsObj.total_patients_lifetime || 0,
            surgeries: statsObj.surgeries || 0,
            reviews: statsObj.reviews || 0
          });
        }

        // 3. Fetch Today's Appointments/Patients
        const appointmentsRes = await apiFetch('/api/v1/doctor-dashboard/appointments/today');
        if (appointmentsRes && appointmentsRes.ok) {
          const apptData = await appointmentsRes.json();
          const appointments = apptData.appointments || apptData.data?.appointments || [];
          const mappedPatients = appointments.map((apt, idx) => ({
            id: apt.id || apt._id || idx,
            time: apt.appointment_time || apt.time || 'N/A',
            status: apt.status || 'Pending',
            reason: apt.reason || apt.appointment_reason || 'Routine check up',
            name: apt.patient_name || apt.patient || 'Unknown Patient',
            visitType: apt.visitType || (apt.status === 'Urgent' || apt.type === 'Urgent' ? 'urgent' : 'check-up')
          }));
          setPatients(mappedPatients);
        }

        // 4. Fetch Weekly Schedule
        const scheduleRes = await apiFetch('/api/v1/doctor-management/schedule/weekly');
        if (scheduleRes && scheduleRes.ok) {
          const schedData = await scheduleRes.json();
          const weeklyData = schedData.data || schedData || {};
          const dailySchedules = weeklyData.daily_schedules || [];
          if (dailySchedules.length > 0) {
            const mappedAvailability = dailySchedules.map(day => {
              const dayName = day.day_name.charAt(0).toUpperCase() + day.day_name.slice(1).toLowerCase();
              let morningVal = '-';
              if (day.has_schedule && day.start_time && day.end_time) {
                morningVal = `${day.start_time} - ${day.end_time}`;
              }
              return {
                day: dayName,
                morning: morningVal,
                afternoon: '-',
                evening: '-'
              };
            });
            setAvailability(mappedAvailability);
          }
        }
      } catch (error) {
        console.error('Error fetching doctor profile dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleImageChange = () => {
    // In React Native, you would use react-native-image-picker or expo-image-picker
    Alert.alert("Image Picker", "Implement image picker here");
  };

  const handleInputChange = (name, value) => {
    setProfile(prev => ({ ...prev, [name]: value }));
  };

  const toggleProfileEdit = async () => {
    if (isEditingProfile) {
      setLoading(true);
      try {
        const payloadData = {};
        
        if (profile.email) payloadData.email = profile.email;
        if (profile.phone) payloadData.phone = profile.phone;
        if (profile.address) payloadData.address = profile.address;
        if (profile.specialization) payloadData.specialization = profile.specialization;
        if (profile.consultation_fee !== undefined && profile.consultation_fee !== null) payloadData.consultation_fee = profile.consultation_fee;
        if (profile.emergency_contact) payloadData.emergency_contact = profile.emergency_contact;
        if (profile.bio !== undefined && profile.bio !== null) payloadData.bio = profile.bio;
        if (profile.languages_spoken && profile.languages_spoken.length > 0) payloadData.languages_spoken = profile.languages_spoken;
        if (profile.is_available_for_emergency !== undefined) payloadData.is_available_for_emergency = profile.is_available_for_emergency;
        if (profile.is_accepting_new_patients !== undefined) payloadData.is_accepting_new_patients = profile.is_accepting_new_patients;

        const response = await apiFetch(DOCTOR_PROFILE_UPDATE, {
          method: 'PATCH',
          body: JSON.stringify(payloadData),
          headers: {
            'Content-Type': 'application/json'
          }
        });

        const result = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(result?.detail || result?.message || 'Failed to update profile');
        }

        Alert.alert("Success", "Profile updated successfully!");
      } catch (error) {
        console.error('Error updating profile:', error);
        Alert.alert("Error", error.message || 'Failed to update profile');
      } finally {
        setLoading(false);
      }
    }
    setIsEditingProfile(!isEditingProfile);
  };

  // ------------- SCHEDULE TABLE STATE -------------
  const [isEditingSchedule, setIsEditingSchedule] = useState(false);
  const [availability, setAvailability] = useState([
    { day: 'Monday', morning: '-', afternoon: '-', evening: '-' },
    { day: 'Tuesday', morning: '-', afternoon: '-', evening: '-' },
    { day: 'Wednesday', morning: '-', afternoon: '-', evening: '-' },
    { day: 'Thursday', morning: '-', afternoon: '-', evening: '-' },
    { day: 'Friday', morning: '-', afternoon: '-', evening: '-' },
    { day: 'Saturday', morning: '-', afternoon: '-', evening: '-' },
    { day: 'Sunday', morning: '-', afternoon: '-', evening: '-' }
  ]);

  const handleScheduleChange = (index, field, value) => {
    const newAvailability = [...availability];
    newAvailability[index][field] = value;
    setAvailability(newAvailability);
  };

  const toggleScheduleEdit = () => {
    if (isEditingSchedule) {
      Alert.alert("Success", "Weekly schedule saved successfully!");
    }
    setIsEditingSchedule(!isEditingSchedule);
  };

  // ------------- PATIENTS STATE & FILTERING -------------
  const [visitType, setVisitType] = useState('check-up');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;
  
  const filteredPatients = patients.filter(p => p.visitType === visitType);
  const totalPages = Math.ceil(filteredPatients.length / itemsPerPage) || 1;
  
  useEffect(() => {
    setCurrentPage(1);
  }, [visitType]);

  const paginatedPatients = filteredPatients.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleActionClick = (action) => {
    Alert.alert("Action", `Connecting to: ${action} module...`);
  };

  const getStatusStyle = (status) => {
    switch(status) {
      case 'Confirm': return { borderColor: '#bbf7d0', color: '#22c55e', backgroundColor: '#f0fdf4' };
      case 'Pending': return { borderColor: '#e5e7eb', color: '#6b7280', backgroundColor: '#ffffff' };
      case 'Canceled': return { borderColor: '#fca5a5', color: '#ef4444', backgroundColor: '#fef2f2' };
      default: return { borderColor: '#e5e7eb', color: '#6b7280', backgroundColor: '#ffffff' };
    }
  };

  if (loading) {
      return (
          <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#2563eb" />
          </View>
      )
  }

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          onPress={() => navigation?.goBack()}
          style={styles.backButton}
        >
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Doctor profile</Text>
      </View>

      <View style={styles.contentLayout}>
        
        {/* ========================================================= */}
        {/* LEFT COLUMN - PROFILE CARD                                */}
        {/* ========================================================= */}
        <View style={styles.profileCard}>
          
          <TouchableOpacity 
            onPress={toggleProfileEdit}
            style={[styles.editButton, isEditingProfile ? {backgroundColor: '#22c55e'} : {backgroundColor: '#1a1c1e'}]}
          >
            <Text style={{color: 'white', fontSize: 16}}>{isEditingProfile ? "✓" : "✎"}</Text>
          </TouchableOpacity>

          <View style={styles.profileHeader}>
            <TouchableOpacity onPress={isEditingProfile ? handleImageChange : null} style={styles.avatarContainer}>
              <Image source={{ uri: profile.avatar || DEFAULT_AVATAR }} style={styles.avatar} />
              {isEditingProfile && (
                <View style={styles.avatarOverlay}>
                    <Text style={{color: 'white', fontSize: 12}}>Change Logo</Text>
                </View>
              )}
            </TouchableOpacity>
            
            <View style={styles.availableBadge}>
                <Text style={styles.availableBadgeText}>Available</Text>
            </View>
            
            {isEditingProfile ? (
              <TextInput 
                value={profile.name} onChangeText={(v) => handleInputChange('name', v)}
                style={styles.nameInput}
              />
            ) : (
              <Text style={styles.nameText}>{profile.name}</Text>
            )}
            
            {isEditingProfile ? (
              <TextInput 
                value={profile.title} onChangeText={(v) => handleInputChange('title', v)}
                style={styles.titleInput}
              />
            ) : (
              <Text style={styles.titleText}>{profile.title}</Text>
            )}
          </View>

          <View style={styles.actionButtons}>
            <TouchableOpacity onPress={() => handleActionClick('Voice Call')} style={styles.iconButton}>
               <Text>📞</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => handleActionClick('Appointment Booking')} style={styles.bookingButton}>
              <Text style={styles.bookingButtonText}>🗓 Booking</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => handleActionClick('Messages')} style={styles.iconButton}>
               <Text>✉️</Text>
            </TouchableOpacity>
          </View>

          {/* Details List */}
          <View style={styles.detailsList}>
            {[ 
              { label: "Gender", key: "gender" },
              { label: "Email", key: "email" },
              { label: "Phone number", key: "phone" },
              { label: "Address", key: "address" },
              { label: "Experience", key: "experience" },
              { label: "Education", key: "education" },
              { label: "Staff ID", key: "staff_id" },
              { label: "Department", key: "department_name" },
              { label: "License No.", key: "medical_license_number" },
              { label: "Consultation Fee", key: "consultation_fee", format: (val) => val ? `$${val}` : 'Not set' },
              { label: "Emergency Contact", key: "emergency_contact" },
              { label: "Joining Date", key: "joining_date" },
              { label: "Shift Timing", key: "shift_timing" },
              { label: "Languages", key: "languages_spoken", format: (val) => Array.isArray(val) && val.length > 0 ? val.join(', ') : 'Not specified' }
            ].map((item, idx) => (
              <View key={idx} style={styles.detailRow}>
                <View style={styles.detailLabelContainer}>
                  <Text style={styles.detailLabel}>{item.label}</Text>
                </View>
                {isEditingProfile ? (
                  <TextInput 
                    value={String(profile[item.key] || '')} 
                    onChangeText={(val) => handleInputChange(item.key, val)}
                    style={styles.detailInput}
                  />
                ) : (
                  <Text style={styles.detailValue}>
                    {item.format ? item.format(profile[item.key]) : (profile[item.key] || 'Not specified')}
                  </Text>
                )}
              </View>
            ))}
          </View>
        </View>

        {/* ========================================================= */}
        {/* RIGHT COLUMN - STATS & SECTIONS                           */}
        {/* ========================================================= */}
        <View style={styles.rightColumn}>
          
          <View style={styles.statsContainer}>
            <View style={styles.statCard}>
              <Text style={styles.statTitle}>Total patients</Text>
              <Text style={styles.statValue}>{stats.totalPatients}</Text>
              <Text style={styles.statDesc}>Total lifetime patients seen.</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statTitle}>Surgeries</Text>
              <Text style={styles.statValue}>{stats.surgeries || 0}</Text>
              <Text style={styles.statDesc}>Total surgeries completed.</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statTitle}>Reviews</Text>
              <Text style={styles.statValue}>{stats.reviews ? stats.reviews.toFixed(1) : '0.0'} <Text style={styles.statValueSmall}>/5.0</Text></Text>
              <Text style={styles.statDesc}>Average patient feedback rating.</Text>
            </View>
          </View>

          {/* Today Patient Section */}
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Today patient</Text>
              <View style={styles.filterControls}>
                <TouchableOpacity style={styles.radioBtn} onPress={() => setVisitType('check-up')}>
                    <View style={[styles.radioOuter, visitType === 'check-up' && styles.radioOuterSelected]}>
                        {visitType === 'check-up' && <View style={styles.radioInner} />}
                    </View>
                    <Text style={visitType === 'check-up' ? styles.radioTextSelected : styles.radioText}>Check-up</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.radioBtn} onPress={() => setVisitType('urgent')}>
                    <View style={[styles.radioOuter, visitType === 'urgent' && styles.radioOuterSelected]}>
                        {visitType === 'urgent' && <View style={styles.radioInner} />}
                    </View>
                    <Text style={visitType === 'urgent' ? styles.radioTextSelected : styles.radioText}>Urgent visit</Text>
                </TouchableOpacity>

                <View style={styles.pagination}>
                  <Text style={styles.pageText}>{currentPage}/{totalPages}</Text>
                  <TouchableOpacity onPress={() => setCurrentPage(prev => Math.max(1, prev - 1))}>
                      <Text style={styles.pageArrow}>{'<'}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}>
                      <Text style={styles.pageArrow}>{'>'}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            <View style={styles.patientsGrid}>
              {paginatedPatients.length > 0 ? (
                paginatedPatients.map((patient) => {
                  const isActive = patient.status === 'Pending' || (patient.status === 'Confirm' && patient.visitType === 'urgent');
                  const statusStyle = getStatusStyle(patient.status);

                  return (
                    <TouchableOpacity 
                      key={patient.id} 
                      onPress={() => handleActionClick(`View Patient: ${patient.name}`)}
                      style={[styles.patientCard, isActive ? styles.patientCardActive : null]}
                    >
                      <View style={styles.patientCardHeader}>
                        <Text style={styles.patientTime}>{patient.time}</Text>
                        <View style={[styles.statusBadge, { backgroundColor: statusStyle.backgroundColor, borderColor: statusStyle.borderColor }]}>
                            <Text style={[styles.statusBadgeText, { color: statusStyle.color }]}>{patient.status}</Text>
                        </View>
                      </View>
                      <Text style={styles.patientReason}>{patient.reason}</Text>
                      <Text style={styles.patientName}>{patient.name}</Text>
                    </TouchableOpacity>
                  );
                })
              ) : (
                <Text style={styles.emptyText}>No patients scheduled for {visitType} visits.</Text>
              )}
            </View>
          </View>

          {/* Weekly Availability Section */}
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Weekly Availability</Text>
              <TouchableOpacity 
                onPress={toggleScheduleEdit}
                style={[styles.scheduleEditBtn, isEditingSchedule ? styles.scheduleEditBtnActive : null]}
              >
                <Text style={isEditingSchedule ? {color: 'white', fontWeight: 'bold'} : {color: '#4b5563', fontWeight: 'bold'}}>
                  {isEditingSchedule ? "Save schedule" : "Edit schedule"}
                </Text>
              </TouchableOpacity>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.table}>
                <View style={styles.tableHeader}>
                  <Text style={[styles.tableCell, styles.tableHeaderCell]}>Day</Text>
                  <Text style={[styles.tableCell, styles.tableHeaderCell]}>Morning</Text>
                  <Text style={[styles.tableCell, styles.tableHeaderCell]}>Afternoon</Text>
                  <Text style={[styles.tableCell, styles.tableHeaderCell]}>Evening</Text>
                </View>
                {availability.map((row, idx) => (
                  <View key={idx} style={styles.tableRow}>
                    <Text style={[styles.tableCell, styles.tableDayCell]}>{row.day}</Text>
                    
                    {['morning', 'afternoon', 'evening'].map((timeOfDay) => (
                        <View key={timeOfDay} style={styles.tableCell}>
                          {isEditingSchedule ? (
                            <TextInput 
                              value={row[timeOfDay]} 
                              onChangeText={(val) => handleScheduleChange(idx, timeOfDay, val)}
                              style={styles.scheduleInput}
                              placeholder="-"
                            />
                          ) : (
                            row[timeOfDay] !== '-' && row[timeOfDay] !== '' ? (
                              <View style={styles.timeBadge}>
                                  <Text style={styles.timeBadgeText}>{row[timeOfDay]}</Text>
                              </View>
                            ) : (
                              <Text style={styles.timeBadgeEmpty}>-</Text>
                            )
                          )}
                        </View>
                    ))}
                  </View>
                ))}
              </View>
            </ScrollView>
          </View>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  container: { flex: 1, backgroundColor: '#f8f9fa', padding: 16 },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 24, gap: 16 },
  backButton: { backgroundColor: 'white', width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 2, elevation: 2 },
  backIcon: { fontSize: 20, color: '#4b5563' },
  headerTitle: { fontSize: 28, fontWeight: 'bold', color: '#111827' },
  contentLayout: { flexDirection: 'column', gap: 24 }, // adjust this for web/tablet to row
  profileCard: { backgroundColor: 'white', borderRadius: 32, padding: 24, paddingTop: 48, position: 'relative' },
  editButton: { position: 'absolute', top: 24, right: 24, width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center', zIndex: 10 },
  profileHeader: { alignItems: 'center', marginBottom: 32, position: 'relative' },
  avatarContainer: { width: 160, height: 160, borderRadius: 32, borderWidth: 4, borderColor: 'white', backgroundColor: '#eff6ff', marginBottom: 24, overflow: 'hidden' },
  avatar: { width: '100%', height: '100%' },
  avatarOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center' },
  availableBadge: { position: 'absolute', top: 8, right: '15%', backgroundColor: '#f0fdf4', borderColor: '#bbf7d0', borderWidth: 1, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 16 },
  availableBadgeText: { color: '#22c55e', fontSize: 12, fontWeight: 'bold' },
  nameText: { fontSize: 26, fontWeight: 'bold', color: '#111827', marginBottom: 4 },
  nameInput: { fontSize: 26, fontWeight: 'bold', color: '#111827', marginBottom: 4, borderBottomWidth: 2, borderBottomColor: '#3b82f6', textAlign: 'center' },
  titleText: { fontSize: 15, color: '#6b7280', fontWeight: '500' },
  titleInput: { fontSize: 15, color: '#6b7280', fontWeight: '500', borderBottomWidth: 1, borderBottomColor: '#d1d5db', textAlign: 'center' },
  actionButtons: { flexDirection: 'row', justifyContent: 'center', gap: 12, borderBottomWidth: 1, borderBottomColor: '#f3f4f6', paddingBottom: 32, marginBottom: 24 },
  iconButton: { width: 48, height: 48, borderRadius: 18, backgroundColor: '#f8f9fa', borderWidth: 1, borderColor: '#f3f4f6', justifyContent: 'center', alignItems: 'center' },
  bookingButton: { flex: 1.5, height: 48, borderRadius: 20, backgroundColor: '#2563eb', justifyContent: 'center', alignItems: 'center', flexDirection: 'row', gap: 8 },
  bookingButtonText: { color: 'white', fontWeight: 'bold', fontSize: 16 },
  detailsList: { gap: 16 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  detailLabelContainer: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  detailLabel: { fontSize: 15, fontWeight: '500', color: '#9ca3af' },
  detailValue: { fontSize: 15, fontWeight: '600', color: '#111827', maxWidth: 180, textAlign: 'right' },
  detailInput: { borderWidth: 1, borderColor: '#bfdbfe', backgroundColor: '#eff6ff', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4, fontSize: 14, maxWidth: 180, textAlign: 'right' },
  rightColumn: { flex: 1, gap: 24 },
  statsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  statCard: { flex: 1, minWidth: 200, backgroundColor: 'white', borderRadius: 28, padding: 24, borderWidth: 1, borderColor: '#f3f4f6' },
  statTitle: { fontSize: 16, color: '#4b5563', fontWeight: '500', marginBottom: 16 },
  statValue: { fontSize: 34, fontWeight: 'bold', color: '#111827' },
  statValueSmall: { fontSize: 16, color: '#9ca3af', fontWeight: '500' },
  statDesc: { fontSize: 13, color: '#9ca3af', marginTop: 24, lineHeight: 20 },
  sectionCard: { backgroundColor: 'white', borderRadius: 32, padding: 24, borderWidth: 1, borderColor: '#f3f4f6' },
  sectionHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16, marginBottom: 24 },
  sectionTitle: { fontSize: 20, fontWeight: 'bold', color: '#111827' },
  filterControls: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 16 },
  radioBtn: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  radioOuter: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: '#d1d5db', justifyContent: 'center', alignItems: 'center' },
  radioOuterSelected: { borderColor: '#3b82f6' },
  radioInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#3b82f6' },
  radioText: { color: '#6b7280', fontSize: 15, fontWeight: '500' },
  radioTextSelected: { color: '#111827', fontSize: 15, fontWeight: '500' },
  pagination: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#f9fafb', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 4, borderWidth: 1, borderColor: '#f3f4f6' },
  pageText: { fontSize: 14, fontWeight: '500', color: '#4b5563' },
  pageArrow: { fontSize: 18, fontWeight: 'bold', color: '#4b5563', paddingHorizontal: 8 },
  patientsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  patientCard: { flex: 1, minWidth: '45%', padding: 22, borderRadius: 24, borderWidth: 1, borderColor: '#f3f4f6', backgroundColor: 'white' },
  patientCardActive: { backgroundColor: '#f0f6ff', borderColor: '#dbeafe' },
  patientCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  patientTime: { fontSize: 14, fontWeight: '600', color: '#111827' },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, borderWidth: 1 },
  statusBadgeText: { fontSize: 11, fontWeight: 'bold', textTransform: 'uppercase' },
  patientReason: { fontSize: 17, fontWeight: '600', color: '#111827', marginBottom: 14 },
  patientName: { fontSize: 15, fontWeight: '500', color: '#6b7280' },
  emptyText: { textAlign: 'center', color: '#9ca3af', paddingVertical: 40, width: '100%' },
  scheduleEditBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 12, backgroundColor: '#f8f9fa', borderWidth: 1, borderColor: '#e5e7eb' },
  scheduleEditBtnActive: { backgroundColor: '#22c55e', borderColor: '#22c55e' },
  table: { minWidth: 600 },
  tableHeader: { flexDirection: 'row', backgroundColor: '#f8fbff', borderTopLeftRadius: 12, borderTopRightRadius: 12 },
  tableHeaderCell: { fontSize: 13, fontWeight: '600', color: '#64748b', textTransform: 'uppercase' },
  tableRow: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  tableCell: { width: 150, padding: 16, justifyContent: 'center' },
  tableDayCell: { fontSize: 14.5, fontWeight: '600', color: '#1f2937' },
  scheduleInput: { borderWidth: 1, borderColor: '#86efac', backgroundColor: 'white', borderRadius: 6, paddingHorizontal: 12, paddingVertical: 6, fontSize: 13, fontWeight: '500', color: '#059669' },
  timeBadge: { backgroundColor: '#ecfdf5', alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6 },
  timeBadgeText: { color: '#059669', fontSize: 13, fontWeight: '500' },
  timeBadgeEmpty: { color: '#9ca3af', fontSize: 13, fontWeight: '500' }
});

export default DoctorProfile;
