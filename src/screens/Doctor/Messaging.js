import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, TextInput,
  ActivityIndicator, Switch, Alert, KeyboardAvoidingView, Platform
} from 'react-native';
import { Ionicons, FontAwesome5 } from "@expo/vector-icons";
import DoctorLayout from "./DoctorLayout";
import { getDoctorMessages, sendDoctorMessage, markDoctorMessageRead } from '../../services/doctorApi';

const LoadingSpinner = () => (
  <View className="flex-1 justify-center items-center bg-[#F8FAFC]">
    <ActivityIndicator size="large" color="#2563EB" />
  </View>
);

const MessagingContent = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [messages, setMessages] = useState([]);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [sending, setSending] = useState(false);
  const [markingRead, setMarkingRead] = useState(null);

  // Compose form state
  const [recipientUserId, setRecipientUserId] = useState('');
  const [msgTitle, setMsgTitle] = useState('');
  const [msgBody, setMsgBody] = useState('');
  const [msgEventType, setMsgEventType] = useState('NEW_MESSAGE');

  const [notificationSettings, setNotificationSettings] = useState({
    appointmentReminders: true,
    labResults: true,
    messages: true,
    emergencyAlerts: true
  });

  useEffect(() => {
    loadMessages();
  }, [unreadOnly]);

  const loadMessages = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getDoctorMessages({ limit: 100, unreadOnly });
      setMessages(Array.isArray(data) ? data : data?.messages || data?.data || []);
    } catch (err) {
      if (err.response?.status === 404 || err.message?.includes('404')) {
        // Silently ignore 404s for testing UI if endpoint is not ready
        setMessages([]);
      } else {
        setError(err.message || 'Failed to load messages');
        setMessages([]);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async () => {
    if (!recipientUserId.trim() || !msgTitle.trim() || !msgBody.trim()) return;
    try {
      setSending(true);
      await sendDoctorMessage({
        recipientUserId: recipientUserId.trim(),
        title: msgTitle.trim(),
        body: msgBody.trim(),
        eventType: msgEventType,
      });
      setRecipientUserId('');
      setMsgTitle('');
      setMsgBody('');
      setMsgEventType('NEW_MESSAGE');
      Alert.alert('Success', 'Message sent successfully!');
      loadMessages();
    } catch (err) {
      if (err.response?.status === 404 || err.message?.includes('404')) {
        Alert.alert('Test Mode', 'Message sent successfully! (Simulated due to 404)');
      } else {
        Alert.alert('Error', 'Failed to send message: ' + err.message);
      }
    } finally {
      setSending(false);
    }
  };

  const handleMarkAsRead = async (msg) => {
    if (msg.isRead || !msg.source || !msg.id) return;
    try {
      setMarkingRead(msg.id);
      await markDoctorMessageRead({ source: msg.source, messageId: msg.id });
      setMessages(prev =>
        prev.map(m => m.id === msg.id ? { ...m, isRead: true, readAt: new Date().toISOString() } : m)
      );
    } catch (err) {
      if (err.response?.status !== 404 && !err.message?.includes('404')) {
         console.warn('Failed to mark as read:', err);
      }
    } finally {
      setMarkingRead(null);
    }
  };

  const handleNotificationSettingChange = (setting, value) => {
    setNotificationSettings(prev => ({ ...prev, [setting]: value }));
  };

  const formatTime = (isoString) => {
    if (!isoString) return '';
    const d = new Date(isoString);
    const now = new Date();
    const diffMs = now - d;
    const diffHours = diffMs / (1000 * 60 * 60);
    if (diffHours < 1) return 'Just now';
    if (diffHours < 24) return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
    if (diffHours < 48) return 'Yesterday';
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const sourceLabel = (source) => {
    if (source === 'telemed') return { label: 'Telemedicine', color: 'bg-blue-100', iconColor: '#3b82f6', text: 'text-blue-600', icon: 'video' };
    if (source === 'prescription') return { label: 'Prescription', color: 'bg-green-100', iconColor: '#22c55e', text: 'text-green-600', icon: 'prescription-bottle-alt' };
    return { label: source || 'System', color: 'bg-gray-100', iconColor: '#6b7280', text: 'text-gray-600', icon: 'bell' };
  };

  const unreadCount = messages.filter(m => !m.isRead).length;

  if (loading) return <LoadingSpinner />;

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} className="flex-1 bg-[#fcfdff]">
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        <View className="p-4 md:p-6 pb-20">
          
          {/* Header */}
          <View className="flex-col md:flex-row md:items-center justify-between mb-6">
            <View className="mb-4 md:mb-0">
              <View className="flex-row items-center">
                <FontAwesome5 name="comments" size={24} color="#3b82f6" className="mr-3" />
                <Text className="text-2xl md:text-3xl font-bold text-gray-800 ml-3">Messaging</Text>
              </View>
              {unreadCount > 0 && (
                <View className="flex-row items-center mt-1">
                  <View className="w-2 h-2 rounded-full bg-blue-500 mr-2" />
                  <Text className="text-sm font-medium text-blue-600">
                    {unreadCount} unread message{unreadCount !== 1 ? 's' : ''}
                  </Text>
                </View>
              )}
            </View>
            <View className="flex-row items-center gap-4">
              <View className="flex-row items-center">
                <Switch
                  value={unreadOnly}
                  onValueChange={setUnreadOnly}
                  trackColor={{ false: "#cbd5e1", true: "#bfdbfe" }}
                  thumbColor={unreadOnly ? "#2563eb" : "#f8fafc"}
                />
                <Text className="text-sm text-gray-600 font-medium ml-2">Unread only</Text>
              </View>
              <TouchableOpacity
                onPress={loadMessages}
                className="px-4 py-2.5 bg-blue-50 flex-row items-center justify-center rounded-lg border border-blue-100"
              >
                <FontAwesome5 name="sync-alt" size={14} color="#2563eb" />
                <Text className="text-blue-700 font-bold ml-2">Refresh</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Error Banner */}
          {error && (
            <View className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl flex-row items-center justify-between">
              <View className="flex-row items-center flex-1">
                <FontAwesome5 name="exclamation-circle" size={20} color="#ef4444" />
                <View className="ml-3 flex-1">
                  <Text className="text-red-700 font-bold">Failed to load messages</Text>
                  <Text className="text-red-600 text-sm mt-0.5">{error}</Text>
                </View>
              </View>
              <TouchableOpacity onPress={loadMessages} className="px-3 py-1.5 ml-2 rounded-lg bg-red-100">
                <Text className="text-red-700 font-medium text-sm">Retry</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Main Content Grid */}
          <View className="flex-col md:flex-row gap-6">
            
            {/* Left Column: Inbox & Form */}
            <View className="flex-1 flex-col gap-6">
              
              {/* Inbox */}
              <View className="bg-white p-5 border border-gray-200 rounded-2xl shadow-sm">
                <View className="flex-row items-center mb-4">
                  <Text className="text-lg font-bold text-gray-800">Inbox</Text>
                  {unreadCount > 0 && (
                    <View className="ml-3 bg-blue-500 px-2 py-0.5 rounded-full">
                      <Text className="text-white text-xs font-bold">{unreadCount}</Text>
                    </View>
                  )}
                </View>

                {messages.map(msg => {
                  const src = sourceLabel(msg.source);
                  const isMarking = markingRead === msg.id;
                  return (
                    <TouchableOpacity
                      key={msg.id}
                      onPress={() => handleMarkAsRead(msg)}
                      activeOpacity={0.7}
                      className={`flex-row items-start p-4 border mb-3 rounded-xl ${
                        !msg.isRead ? 'bg-blue-50 border-blue-200' : 'bg-white border-gray-100'
                      }`}
                    >
                      <View className={`w-10 h-10 rounded-full items-center justify-center mr-3 ${src.color}`}>
                        {isMarking ? (
                          <ActivityIndicator size="small" color={src.iconColor} />
                        ) : (
                          <FontAwesome5 name={src.icon} size={16} color={src.iconColor} />
                        )}
                      </View>
                      <View className="flex-1">
                        <View className="flex-row justify-between items-start mb-1">
                          <View className="flex-1 pr-2">
                            <Text className={`font-bold text-base ${!msg.isRead ? 'text-blue-900' : 'text-gray-800'}`} numberOfLines={1}>
                              {msg.title || '(No title)'}
                            </Text>
                            <View className="flex-row mt-1">
                              <Text className={`text-[10px] uppercase font-black tracking-wider px-1.5 py-0.5 rounded ${src.color} ${src.text}`}>
                                {src.label}
                              </Text>
                            </View>
                          </View>
                          <Text className="text-xs text-gray-400 font-medium">{formatTime(msg.createdAt)}</Text>
                        </View>
                        {msg.body ? (
                          <Text className={`text-sm mt-1 ${!msg.isRead ? 'text-gray-800 font-medium' : 'text-gray-500'}`}>
                            {msg.body}
                          </Text>
                        ) : null}
                        {msg.eventType ? (
                          <Text className="text-xs text-gray-400 mt-2 font-medium">Event: {msg.eventType}</Text>
                        ) : null}
                      </View>
                      {!msg.isRead && (
                        <View className="w-2 h-2 rounded-full bg-blue-500 ml-2 mt-2" />
                      )}
                    </TouchableOpacity>
                  );
                })}

                {messages.length === 0 && !error && (
                  <View className="items-center py-12">
                    <FontAwesome5 name="comments" size={40} color="#cbd5e1" />
                    <Text className="font-bold text-gray-500 mt-4 text-lg">No messages found</Text>
                    <Text className="text-sm text-gray-400 mt-1">
                      {unreadOnly ? 'No unread messages.' : 'Your inbox is empty.'}
                    </Text>
                  </View>
                )}
              </View>

              {/* Compose Form */}
              <View className="bg-gray-50 p-5 border border-gray-200 rounded-2xl">
                <View className="flex-row items-center mb-4">
                  <FontAwesome5 name="paper-plane" size={16} color="#3b82f6" />
                  <Text className="text-lg font-bold text-gray-800 ml-2">Send Notification</Text>
                </View>
                
                <View className="mb-4">
                  <Text className="text-xs font-bold text-gray-500 uppercase mb-1.5 ml-1">Recipient User ID</Text>
                  <TextInput
                    value={recipientUserId}
                    onChangeText={setRecipientUserId}
                    placeholder="Enter recipient ID..."
                    className="w-full bg-white border border-gray-300 rounded-xl p-3 text-gray-800"
                  />
                </View>

                <View className="mb-4">
                  <Text className="text-xs font-bold text-gray-500 uppercase mb-1.5 ml-1">Title</Text>
                  <TextInput
                    value={msgTitle}
                    onChangeText={setMsgTitle}
                    placeholder="Message title..."
                    className="w-full bg-white border border-gray-300 rounded-xl p-3 text-gray-800"
                  />
                </View>

                <View className="mb-4">
                  <Text className="text-xs font-bold text-gray-500 uppercase mb-1.5 ml-1">Message Body</Text>
                  <TextInput
                    value={msgBody}
                    onChangeText={setMsgBody}
                    multiline
                    numberOfLines={3}
                    textAlignVertical="top"
                    placeholder="Type your message here..."
                    className="w-full min-h-[80px] bg-white border border-gray-300 rounded-xl p-3 text-gray-800"
                  />
                </View>

                <TouchableOpacity
                  onPress={handleSendMessage}
                  disabled={sending || !recipientUserId.trim() || !msgTitle.trim() || !msgBody.trim()}
                  className={`py-3.5 rounded-xl flex-row items-center justify-center mt-2 ${
                    (sending || !recipientUserId.trim() || !msgTitle.trim() || !msgBody.trim()) 
                      ? 'bg-blue-300' 
                      : 'bg-blue-600'
                  }`}
                >
                  {sending ? (
                    <>
                      <ActivityIndicator color="white" size="small" />
                      <Text className="text-white font-bold ml-2">Sending...</Text>
                    </>
                  ) : (
                    <>
                      <FontAwesome5 name="paper-plane" size={14} color="white" />
                      <Text className="text-white font-bold ml-2">Send Message</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>

            </View>

            {/* Right Column: Sidebar */}
            <View className="flex-col gap-6 md:w-80">
              
              {/* Summary */}
              <View className="bg-white p-5 border border-gray-200 rounded-2xl shadow-sm">
                <Text className="text-lg font-bold text-gray-800 mb-4">Summary</Text>
                
                <View className="flex-row justify-between items-center bg-blue-50/50 p-3 rounded-xl mb-3 border border-blue-100">
                  <View className="flex-row items-center">
                    <FontAwesome5 name="envelope" size={14} color="#3b82f6" className="w-6 text-center" />
                    <Text className="text-sm font-medium text-gray-700 ml-2">Total</Text>
                  </View>
                  <Text className="font-bold text-blue-700 text-base">{messages.length}</Text>
                </View>

                <View className="flex-row justify-between items-center bg-orange-50/50 p-3 rounded-xl mb-3 border border-orange-100">
                  <View className="flex-row items-center">
                    <FontAwesome5 name="envelope-open" size={14} color="#f97316" className="w-6 text-center" />
                    <Text className="text-sm font-medium text-gray-700 ml-2">Unread</Text>
                  </View>
                  <Text className="font-bold text-orange-700 text-base">{unreadCount}</Text>
                </View>

                <View className="flex-row justify-between items-center bg-blue-50 p-3 rounded-xl mb-3 border border-blue-100">
                  <View className="flex-row items-center">
                    <FontAwesome5 name="video" size={14} color="#3b82f6" className="w-6 text-center" />
                    <Text className="text-sm font-medium text-gray-700 ml-2">Telemedicine</Text>
                  </View>
                  <Text className="font-bold text-blue-700 text-base">
                    {messages.filter(m => m.source === 'telemed').length}
                  </Text>
                </View>

                <View className="flex-row justify-between items-center bg-green-50 p-3 rounded-xl border border-green-100">
                  <View className="flex-row items-center">
                    <FontAwesome5 name="prescription-bottle-alt" size={14} color="#22c55e" className="w-6 text-center" />
                    <Text className="text-sm font-medium text-gray-700 ml-2">Prescription</Text>
                  </View>
                  <Text className="font-bold text-green-700 text-base">
                    {messages.filter(m => m.source === 'prescription').length}
                  </Text>
                </View>
              </View>

              {/* Settings */}
              <View className="bg-white p-5 border border-gray-200 rounded-2xl shadow-sm">
                <Text className="text-lg font-bold text-gray-800 mb-4">Notification Settings</Text>
                
                {[
                  { key: 'appointmentReminders', label: 'Appointment Reminders', icon: 'calendar-check' },
                  { key: 'labResults', label: 'Lab Results', icon: 'flask' },
                  { key: 'messages', label: 'Messages', icon: 'comments' },
                  { key: 'emergencyAlerts', label: 'Emergency Alerts', icon: 'exclamation-triangle' }
                ].map((setting) => (
                  <View key={setting.key} className="flex-row items-center justify-between py-3 border-b border-gray-100">
                    <View className="flex-row items-center">
                      <FontAwesome5 name={setting.icon} size={14} color="#94a3b8" className="w-6 text-center" />
                      <Text className="text-sm font-medium text-gray-700 ml-2">{setting.label}</Text>
                    </View>
                    <Switch
                      value={notificationSettings[setting.key]}
                      onValueChange={(val) => handleNotificationSettingChange(setting.key, val)}
                      trackColor={{ false: "#e2e8f0", true: "#bfdbfe" }}
                      thumbColor={notificationSettings[setting.key] ? "#3b82f6" : "#f8fafc"}
                    />
                  </View>
                ))}

                <View className="mt-4 bg-gray-50 p-3 rounded-xl flex-row items-center justify-between border border-gray-100">
                  <Text className="text-sm font-medium text-gray-600">Notifications are</Text>
                  <Text className={`font-bold text-sm ${Object.values(notificationSettings).some(v => v) ? 'text-green-600' : 'text-red-600'}`}>
                    {Object.values(notificationSettings).some(v => v) ? 'Enabled' : 'Disabled'}
                  </Text>
                </View>
              </View>

            </View>
          </View>

        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default function Messaging() {
  return (
    <DoctorLayout>
      <MessagingContent />
    </DoctorLayout>
  );
}
