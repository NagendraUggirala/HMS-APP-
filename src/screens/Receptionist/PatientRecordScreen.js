import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  Modal,
  ActivityIndicator,
  StyleSheet,
  ScrollView,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialIcons } from "@expo/vector-icons";
import ReceptionistLayout from "./ReceptionistLayout";

import { api } from "../../services/api";

const PatientRecords = () => {
  const [patients, setPatients] = useState([]);
  const [totalPatients, setTotalPatients] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [editFormData, setEditFormData] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const [isFetchingProfile, setIsFetchingProfile] = useState(false);

  useEffect(() => {
    const fetchLocation = async () => {
      if (editFormData.pincode?.length === 6) {
        try {
          const res = await fetch(
            `https://api.postalpincode.in/pincode/${editFormData.pincode}`
          );
          const data = await res.json();
          if (data[0].Status === "Success") {
            const postOffice = data[0].PostOffice[0];
            setEditFormData((prev) => ({
              ...prev,
              city: postOffice.Division,
              district: postOffice.District,
              state: postOffice.State,
              country: "India",
            }));
          }
        } catch (error) {
          console.error("Error fetching pincode data:", error);
        }
      }
    };
    fetchLocation();
  }, [editFormData.pincode]);

  useEffect(() => {
    const fetchPatients = async () => {
      try {
        setLoading(true);
        // Using the actual search endpoint instead of debug
        const data = await api.searchPatients();
        const list = Array.isArray(data?.patients) ? data.patients : [];
        setPatients(list);
        setTotalPatients(
          Number.isFinite(data?.total_patients) ? data.total_patients : list.length
        );
      } catch (err) {
        setError(err?.message || "An error occurred");
      } finally {
        setLoading(false);
      }
    };

    fetchPatients();
  }, []);

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    return `${date.toLocaleDateString()} ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  };

  const filteredPatients = patients.filter((patient) => {
    const search = searchTerm.toLowerCase();
    return (
      (patient.name && patient.name.toLowerCase().includes(search)) ||
      (patient.email && patient.email.toLowerCase().includes(search)) ||
      (patient.patient_id && patient.patient_id.toLowerCase().includes(search))
    );
  });

  const fetchPatientProfile = async (patientRef) => {
    try {
      setIsFetchingProfile(true);
      console.log("Fetching profile for ref:", patientRef);
      const data = await api.getPatientProfile(patientRef);
      console.log("Fetched profile data:", data);
      return data;
    } catch (err) {
      Alert.alert("API Error", `Failed to fetch profile for ID: ${patientRef}.\nDetails: ${err?.message}`);
      return null;
    } finally {
      setIsFetchingProfile(false);
    }
  };

  const handleEditClick = async (patient) => {
    console.log("Edit clicked for patient:", patient);
    const ref = patient.patient_id || patient.patient_ref || patient.id || patient._id;
    if (!ref) {
      Alert.alert("Error", "Patient reference (ID) is missing in the data object.");
      return;
    }
    const profile = await fetchPatientProfile(ref);
    if (!profile) return;

    setSelectedPatient(profile);
    const patientName = profile.patient_name || profile.name || "";
    const firstName = profile.first_name || patientName.split(" ")[0] || "";
    const lastName = profile.last_name || patientName.split(" ").slice(1).join(" ") || "";
    const standardBloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
    const isOtherBloodGroup = profile.blood_group && !standardBloodGroups.includes(profile.blood_group);

    setEditFormData({
      firstName: firstName,
      lastName: lastName,
      email: profile.email || "",
      phone: profile.phone || "",
      gender: profile.gender ? (profile.gender.charAt(0).toUpperCase() + profile.gender.slice(1).toLowerCase()) : "",
      dob: profile.date_of_birth ? profile.date_of_birth.split("T")[0] : "",
      address: profile.address || "",
      bloodGroup: isOtherBloodGroup ? "other" : (profile.blood_group || ""),
      bloodGroupValue: isOtherBloodGroup ? profile.blood_group : "",
      medicalHistory: profile.medical_history || "",
      id: profile.id || profile._id || profile.patient_id || profile.patient_ref || ref,
      patient_id: profile.patient_id || ref,
      idType: profile.id_type || "",
      idNumber: profile.id_number || "",
      idName: profile.id_name || "",
      pincode: profile.pincode || "",
      city: profile.city || "",
      district: profile.district || "",
      state: profile.state || "",
      country: profile.country || "",
      emergencyContactName: profile.emergency_contact_name || profile.emergency_contact?.name || "",
      emergencyContactRelationship: profile.emergency_contact_relationship || profile.emergency_contact?.relationship || "",
      emergencyContact: (typeof profile.emergency_contact === 'string' ? profile.emergency_contact : profile.emergency_contact?.phone) || profile.emergency_contact_number || "",
      password: "",
    });
    setIsEditModalOpen(true);
  };

  const handleViewClick = async (patient) => {
    console.log("View clicked for patient:", patient);
    const ref = patient.patient_id || patient.patient_ref || patient.id || patient._id;
    if (!ref) {
      Alert.alert("Error", "Patient reference (ID) is missing in the data object.");
      return;
    }
    const profile = await fetchPatientProfile(ref);
    if (!profile) return;
    setSelectedPatient(profile);
    setIsViewModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsEditModalOpen(false);
    setIsViewModalOpen(false);
    setSelectedPatient(null);
  };

  const handleInputChange = (name, value) => {
    setEditFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSaveChanges = async () => {
    try {
      setIsSaving(true);

      const payload = {
        first_name: editFormData.firstName,
        last_name: editFormData.lastName,
        gender: editFormData.gender,
        date_of_birth: editFormData.dob,
        phone: editFormData.phone,
        email: editFormData.email,
        password: editFormData.password || undefined,
        address: editFormData.address,
        pincode: editFormData.pincode,
        city: editFormData.city,
        state: editFormData.state,
        country: editFormData.country,
        district: editFormData.district,
        id_type: editFormData.idType,
        id_number: editFormData.idNumber,
        id_name: editFormData.idType === "Other" ? editFormData.idName : "",
        emergency_contact: {
          name: editFormData.emergencyContactName,
          relationship: editFormData.emergencyContactRelationship,
          phone: editFormData.emergencyContact,
        },
        blood_group:
          editFormData.bloodGroup === "other"
            ? editFormData.bloodGroupValue
            : editFormData.bloodGroup,
        medical_history: editFormData.medicalHistory,
      };

      await api.updatePatient(editFormData.id, payload);

      Alert.alert("Success", "Patient records updated successfully!");
      setIsEditModalOpen(false);
      
      // Refresh the list
      const data = await api.searchPatients();
      const list = Array.isArray(data?.patients) ? data.patients : [];
      setPatients(list);
      setTotalPatients(
        Number.isFinite(data?.total_patients) ? data.total_patients : list.length
      );
    } catch (err) {
      Alert.alert("Error", err?.message || "Failed to update patient records");
    } finally {
      setIsSaving(false);
    }
  };

  const renderPatientCard = ({ item }) => (
    <View style={styles.patientCard}>
      <View style={styles.patientHeader}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {item.name ? item.name.charAt(0).toUpperCase() : "P"}
          </Text>
        </View>
        <View style={styles.patientInfo}>
          <Text style={styles.patientName}>{item.name || "Unknown"}</Text>
          <Text style={styles.patientIdBadge}>
            {item.patient_id || item.patient_ref || "N/A"}
          </Text>
        </View>
        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.iconButton}
            onPress={() => handleViewClick(item)}
            disabled={isFetchingProfile}
          >
            <MaterialIcons name="visibility" size={20} color="#4f46e5" />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.iconButton}
            onPress={() => handleEditClick(item)}
            disabled={isFetchingProfile}
          >
            <MaterialIcons name="edit" size={20} color="#059669" />
          </TouchableOpacity>
        </View>
      </View>
      <View style={styles.patientDetails}>
        <View style={styles.detailRow}>
          <MaterialIcons name="mail-outline" size={16} color="#9ca3af" />
          <Text style={styles.detailText}>{item.email || "N/A"}</Text>
        </View>
        <View style={styles.detailRow}>
          <MaterialIcons name="calendar-today" size={16} color="#9ca3af" />
          <Text style={styles.detailText}>{formatDate(item.created_at)}</Text>
        </View>
      </View>
    </View>
  );

  return (
    <ReceptionistLayout>
      <SafeAreaView style={styles.container}>
        {isFetchingProfile && (
          <View style={styles.overlay}>
            <View style={styles.loadingBox}>
              <ActivityIndicator size="large" color="#4f46e5" />
              <Text style={styles.loadingText}>Fetching Profile...</Text>
            </View>
          </View>
        )}

        <FlatList
          ListHeaderComponent={
            <>
              <View style={styles.header}>
                <View>
                  <Text style={styles.title}>Patient Records</Text>
                  <Text style={styles.subtitle}>View and manage all registered patients</Text>
                </View>
                <View style={styles.statCard}>
                  <View style={styles.statIcon}>
                    <MaterialIcons name="people" size={24} color="#fff" />
                  </View>
                  <View>
                    <Text style={styles.statLabel}>Total Patients</Text>
                    <Text style={styles.statValue}>
                      {loading ? "..." : totalPatients}
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.searchContainer}>
                <MaterialIcons name="search" size={20} color="#9ca3af" style={styles.searchIcon} />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search by name, email or ID..."
                  value={searchTerm}
                  onChangeText={setSearchTerm}
                />
              </View>

              {loading && (
                <View style={styles.centerContainer}>
                  <ActivityIndicator size="large" color="#4f46e5" />
                  <Text style={styles.centerText}>Loading patient records...</Text>
                </View>
              )}

              {error && !loading && (
                <View style={styles.centerContainer}>
                  <MaterialIcons name="warning" size={40} color="#ef4444" />
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              )}

              {!loading && !error && filteredPatients.length === 0 && (
                <View style={styles.centerContainer}>
                  <MaterialIcons name="search" size={40} color="#9ca3af" />
                  <Text style={styles.centerText}>No patient records found.</Text>
                </View>
              )}
            </>
          }
          data={filteredPatients}
          keyExtractor={(item, index) => index.toString()}
          renderItem={renderPatientCard}
          contentContainerStyle={styles.listContent}
        />

        {/* View Modal */}
        <Modal visible={isViewModalOpen} animationType="slide" presentationStyle="pageSheet">
          <SafeAreaView style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Patient Profile</Text>
              <TouchableOpacity onPress={handleCloseModal}>
                <MaterialIcons name="close" size={24} color="#374151" />
              </TouchableOpacity>
            </View>
            {selectedPatient && (
              <ScrollView style={styles.modalBody}>
                <View style={styles.profileHeader}>
                  <View style={styles.largeAvatar}>
                    <Text style={styles.largeAvatarText}>
                      {(selectedPatient.first_name || selectedPatient.name || "P").charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <View>
                    <Text style={styles.profileName}>
                      {selectedPatient.patient_name || selectedPatient.name || `${selectedPatient.first_name || ""} ${selectedPatient.last_name || ""}`.trim() || "N/A"}
                    </Text>
                    <Text style={styles.profileIdBadge}>ID: {selectedPatient.patient_id}</Text>
                  </View>
                </View>

                <SectionTitle title="Personal Information" color="#4f46e5" />
                <View style={styles.cardInfo}>
                  <DetailRow label="First Name" value={selectedPatient.first_name} />
                  <DetailRow label="Last Name" value={selectedPatient.last_name} />
                  <DetailRow label="Gender" value={selectedPatient.gender} />
                  <DetailRow label="DOB" value={selectedPatient.date_of_birth ? new Date(selectedPatient.date_of_birth).toLocaleDateString() : ""} />
                  <DetailRow label="ID Type" value={selectedPatient.id_type} />
                  <DetailRow label="ID Number" value={selectedPatient.id_number} />
                </View>

                <SectionTitle title="Contact Information" color="#3b82f6" />
                <View style={styles.cardInfo}>
                  <DetailRow label="Email" value={selectedPatient.email} />
                  <DetailRow label="Phone" value={selectedPatient.phone} />
                  <DetailRow label="Address" value={selectedPatient.address} />
                  <DetailRow label="City" value={selectedPatient.city} />
                  <DetailRow label="State" value={selectedPatient.state} />
                  <DetailRow label="Pincode" value={selectedPatient.pincode} />
                </View>

                <SectionTitle title="Emergency Contact" color="#f97316" />
                <View style={styles.cardInfo}>
                  <DetailRow label="Name" value={selectedPatient.emergency_contact_name || selectedPatient.emergency_contact?.name} />
                  <DetailRow label="Relationship" value={selectedPatient.emergency_contact_relationship || selectedPatient.emergency_contact?.relationship} />
                  <DetailRow label="Phone" value={(typeof selectedPatient.emergency_contact === 'string' ? selectedPatient.emergency_contact : selectedPatient.emergency_contact?.phone) || selectedPatient.emergency_contact_number} />
                </View>

                <SectionTitle title="Medical Information" color="#ef4444" />
                <View style={styles.cardInfo}>
                  <DetailRow label="Blood Group" value={selectedPatient.blood_group} />
                  <Text style={styles.detailLabel}>Medical History</Text>
                  <Text style={styles.detailValue}>{selectedPatient.medical_history || "No medical history recorded."}</Text>
                </View>
              </ScrollView>
            )}
          </SafeAreaView>
        </Modal>

        {/* Edit Modal */}
        <Modal visible={isEditModalOpen} animationType="slide" presentationStyle="pageSheet">
          <SafeAreaView style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Patient Details</Text>
              <TouchableOpacity onPress={handleCloseModal}>
                <MaterialIcons name="close" size={24} color="#374151" />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalBody}>
              
              <SectionTitle title="Personal Information" color="#4f46e5" />
              <Input label="First Name *" value={editFormData.firstName} onChangeText={(val) => handleInputChange("firstName", val)} />
              <Input label="Last Name *" value={editFormData.lastName} onChangeText={(val) => handleInputChange("lastName", val)} />
              <Input label="Gender *" value={editFormData.gender} onChangeText={(val) => handleInputChange("gender", val)} placeholder="Male, Female, Other" />
              <Input label="Date of Birth *" value={editFormData.dob} onChangeText={(val) => handleInputChange("dob", val)} placeholder="YYYY-MM-DD" />
              
              <SectionTitle title="Contact Information" color="#3b82f6" />
              <Input label="Email Address *" value={editFormData.email} onChangeText={(val) => handleInputChange("email", val)} keyboardType="email-address" />
              <Input label="Phone Number *" value={editFormData.phone} onChangeText={(val) => handleInputChange("phone", val)} keyboardType="phone-pad" />
              <Input label="Pincode" value={editFormData.pincode} onChangeText={(val) => handleInputChange("pincode", val.replace(/\D/g, "").slice(0, 6))} keyboardType="numeric" />
              <Input label="Address" value={editFormData.address} onChangeText={(val) => handleInputChange("address", val)} multiline />
              
              <SectionTitle title="Emergency Contact" color="#f97316" />
              <Input label="Contact Name *" value={editFormData.emergencyContactName} onChangeText={(val) => handleInputChange("emergencyContactName", val)} />
              <Input label="Relationship" value={editFormData.emergencyContactRelationship} onChangeText={(val) => handleInputChange("emergencyContactRelationship", val)} />
              <Input label="Contact Phone *" value={editFormData.emergencyContact} onChangeText={(val) => handleInputChange("emergencyContact", val)} keyboardType="phone-pad" />

              <SectionTitle title="Medical Information" color="#ef4444" />
              <Input label="Blood Group" value={editFormData.bloodGroup} onChangeText={(val) => handleInputChange("bloodGroup", val)} />
              <Input label="Medical History" value={editFormData.medicalHistory} onChangeText={(val) => handleInputChange("medicalHistory", val)} multiline />

              <TouchableOpacity 
                style={[styles.saveButton, isSaving && styles.saveButtonDisabled]} 
                onPress={handleSaveChanges} 
                disabled={isSaving}
              >
                {isSaving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveButtonText}>Update Details</Text>}
              </TouchableOpacity>
              <View style={{ height: 40 }} />
            </ScrollView>
          </SafeAreaView>
        </Modal>

      </SafeAreaView>
    </ReceptionistLayout>
  );
};

// Reusable Components
const SectionTitle = ({ title, color }) => (
  <View style={styles.sectionTitleContainer}>
    <View style={[styles.sectionTitleDot, { backgroundColor: color }]} />
    <Text style={styles.sectionTitle}>{title}</Text>
  </View>
);

const DetailRow = ({ label, value }) => (
  <View style={styles.detailRowContainer}>
    <Text style={styles.detailLabel}>{label}</Text>
    <Text style={styles.detailValue}>{value || "—"}</Text>
  </View>
);

const Input = ({ label, value, onChangeText, ...props }) => (
  <View style={styles.inputContainer}>
    <Text style={styles.inputLabel}>{label}</Text>
    <TextInput
      style={[styles.input, props.multiline && { height: 80, textAlignVertical: 'top' }]}
      value={value}
      onChangeText={onChangeText}
      {...props}
    />
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f9fafb",
  },
  listContent: {
    padding: 16,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
    flexWrap: "wrap",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#1f2937",
  },
  subtitle: {
    fontSize: 14,
    color: "#6b7280",
    marginTop: 4,
  },
  statCard: {
    backgroundColor: "#fff",
    padding: 12,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
    marginTop: 10,
  },
  statIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#3b82f6",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  statLabel: {
    fontSize: 12,
    color: "#6b7280",
    fontWeight: "500",
  },
  statValue: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#1f2937",
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    paddingHorizontal: 12,
    marginBottom: 20,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    height: 40,
    fontSize: 14,
  },
  centerContainer: {
    padding: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  centerText: {
    marginTop: 12,
    fontSize: 16,
    color: "#6b7280",
  },
  errorText: {
    marginTop: 12,
    fontSize: 16,
    color: "#ef4444",
    textAlign: "center",
  },
  patientCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#f3f4f6",
  },
  patientHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#e0e7ff",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  avatarText: {
    color: "#4338ca",
    fontWeight: "bold",
    fontSize: 16,
  },
  patientInfo: {
    flex: 1,
  },
  patientName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#111827",
  },
  patientIdBadge: {
    fontSize: 12,
    color: "#4338ca",
    backgroundColor: "#e0e7ff",
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    marginTop: 4,
    fontWeight: "bold",
  },
  actions: {
    flexDirection: "row",
  },
  iconButton: {
    padding: 8,
    backgroundColor: "#f3f4f6",
    borderRadius: 8,
    marginLeft: 8,
  },
  patientDetails: {
    borderTopWidth: 1,
    borderTopColor: "#f3f4f6",
    paddingTop: 12,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  detailText: {
    fontSize: 12,
    color: "#6b7280",
    marginLeft: 4,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.3)",
    zIndex: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingBox: {
    backgroundColor: "#fff",
    padding: 24,
    borderRadius: 16,
    alignItems: "center",
  },
  loadingText: {
    marginTop: 12,
    color: "#4f46e5",
    fontWeight: "bold",
  },
  modalContainer: {
    flex: 1,
    backgroundColor: "#fff",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#111827",
  },
  modalBody: {
    padding: 16,
  },
  profileHeader: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#eff6ff",
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  largeAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#3b82f6",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
    borderWidth: 3,
    borderColor: "#fff",
  },
  largeAvatarText: {
    color: "#fff",
    fontSize: 24,
    fontWeight: "bold",
  },
  profileName: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#1f2937",
  },
  profileIdBadge: {
    fontSize: 12,
    color: "#4f46e5",
    fontWeight: "bold",
    marginTop: 4,
  },
  sectionTitleContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 16,
    marginBottom: 12,
  },
  sectionTitleDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#9ca3af",
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  cardInfo: {
    backgroundColor: "#f9fafb",
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#f3f4f6",
    marginBottom: 8,
  },
  detailRowContainer: {
    marginBottom: 12,
  },
  detailLabel: {
    fontSize: 11,
    fontWeight: "bold",
    color: "#9ca3af",
    textTransform: "uppercase",
    marginBottom: 2,
  },
  detailValue: {
    fontSize: 14,
    color: "#1f2937",
    fontWeight: "500",
  },
  inputContainer: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#4b5563",
    marginBottom: 6,
  },
  input: {
    backgroundColor: "#f9fafb",
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: "#111827",
  },
  saveButton: {
    backgroundColor: "#10b981",
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 20,
  },
  saveButtonDisabled: {
    opacity: 0.7,
  },
  saveButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
});

export default PatientRecords;
