import React, { useEffect, useState, useCallback } from 'react';
import {
  User, Mail, Phone, Shield, Calendar, Loader, Image, Video, Download, FileText,
  Plus, Clock, CheckCircle, AlertCircle, Users, Target, Award, BookOpen,
  Upload, Link as LinkIcon, Send, BarChart3, TrendingUp, Activity,
  Share2, ChevronDown, ChevronUp, Home, ClipboardList, VideoIcon, Settings,
  FolderOpen, Bell, Menu, X, Eye, CheckSquare, XCircle, Timer
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { format, formatDistanceToNow, isAfter } from 'date-fns';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import CertificateGenerator from '../components/CertificateGenerator';
import Certificate from './certificate';
import Chat from '../components/Chat';

// --- INTERFACES ---
interface Task {
  id: number;
  title: string;
  description: string;
  deadline: string;
  status: 'pending' | 'submitted';
  submission_status?: 'on_time' | 'late';
  submitted_at?: string;
  created_by_name: string;
  assigned_to_name?: string;
  file_path?: string;
  submission_id?: number;
}

interface Meeting {
  id: number;
  title: string;
  meeting_link: string;
  date_time: string;
  description: string;
}

interface Intern {
  id: number;
  name: string;
  email: string;
}

interface Progress {
  internship_set: boolean;
  start_date?: string;
  end_date?: string;
  duration_months?: number;
  total_days?: number;
  elapsed_days?: number;
  remaining_days?: number;
  progress_percentage: number;
  total_tasks?: number;
  completed_tasks?: number;
  task_completion_percentage: number;
  is_completed?: boolean;
  can_generate_certificate?: boolean;
  message?: string;
}

interface SharedFile {
  id: number;
  file_name: string;
  file_url: string;
  created_at: string;
}

interface InternTaskStatus {
  id: number;
  title: string;
  status: 'pending' | 'submitted';
  submission_status?: 'on_time' | 'late';
  deadline: string;
  submission_id?: number;
}

interface InternDetails {
  id: number;
  name: string;
  email: string;
  tasks: InternTaskStatus[];
  completed_count: number;
  pending_count: number;
  late_count: number;
}
// --- END INTERFACES ---

const Dashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // UI States
  const [activePage, setActivePage] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  // Loading states
  const [isLoading, setIsLoading] = useState(true);
  const [tasksLoading, setTasksLoading] = useState(false);
  const [meetingsLoading, setMeetingsLoading] = useState(false);
  const [progressLoading, setProgressLoading] = useState(false);
  const [filesLoading, setFilesLoading] = useState(false);
  const [internsLoading, setInternsLoading] = useState(false);

  // Data states
  const [tasks, setTasks] = useState<Task[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [interns, setInterns] = useState<Intern[]>([]);
  const [progress, setProgress] = useState<Progress>({ internship_set: false, progress_percentage: 0, task_completion_percentage: 0 });
  const [sharedFiles, setSharedFiles] = useState<SharedFile[]>([]);
  const [internDetails, setInternDetails] = useState<InternDetails[]>([]);
  const [internData, setInternData] = useState<any>(null);

  // Notifications state
  const [notifications, setNotifications] = useState<any[]>([]);

  // Form states
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [showMeetingForm, setShowMeetingForm] = useState(false);
  const [showDurationForm, setShowDurationForm] = useState(false);
  const [showShareFileForm, setShowShareFileForm] = useState(false);
  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    deadline: '',
    assigned_to: ''
  });
  const [meetingForm, setMeetingForm] = useState({
    title: '',
    meeting_link: '',
    date_time: '',
    description: ''
  });
  const [durationForm, setDurationForm] = useState({
    intern_id: '',
    duration_months: ''
  });
  const [fileToShare, setFileToShare] = useState<File | null>(null);
  const [selectedInternId, setSelectedInternId] = useState<string>('');

  // Status states
  const [submitStatus, setSubmitStatus] = useState('');
  const [uploadStatus, setUploadStatus] = useState('');
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [isUploading, setIsUploading] = useState<boolean>(false);

  // UI State
  const [expandedIntern, setExpandedIntern] = useState<number | null>(null);
  const [countdown, setCountdown] = useState<string>('');

  // Countdown timer effect for internship start date (modified to allow certificate download from joining date)
  useEffect(() => {
    if (!progress.start_date) {
      setCountdown('');
      return;
    }
    const interval = setInterval(() => {
      const now = new Date();
      const startDate = new Date(progress.start_date!);
      const diff = startDate.getTime() - now.getTime();

      if (diff <= 0) {
        setCountdown('Certificate available');
        clearInterval(interval);
        return;
      }

      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((diff / (1000 * 60)) % 60);
      const seconds = Math.floor((diff / 1000) % 60);

      setCountdown(`${days}d ${hours}h ${minutes}m ${seconds}s`);
    }, 1000);

    return () => clearInterval(interval);
  }, [progress.start_date]);

            {progress.start_date && isAfter(new Date(), new Date(progress.start_date)) ? (
              <div className="bg-white rounded-2xl shadow-lg p-8 border-2 border-dashed border-purple-400">
                <div className="text-center mb-6">
                  <Award className="w-16 h-16 text-purple-600 mx-auto mb-4" />
                  <h2 className="text-2xl font-bold text-gray-900">Your Internship Certificate</h2>
                  <p className="text-gray-600 mt-2">Your certificate is ready for download.</p>
                </div>
                <div className="flex justify-center">
                  <div className="space-y-4">
                    <button
                      onClick={downloadPDF}
                      className="flex items-center px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-500 text-white rounded-xl hover:from-purple-700 hover:to-pink-600 transition-all duration-200 shadow-lg"
                    >
                      <Download className="w-5 h-5 mr-2" />
                      Download Certificate
                    </button>S
                    <div id="certificate">
                      <Certificate
                        intern={{
                          name: user?.name || '',
                          domain: 'Web Development', // Default domain, should be fetched from database
                          gender: 'male', // Default gender, should be fetched from database
                          certNumber: `KKR-${user?.id || '001'}` // Default cert number, should be fetched from database
                        }}
                        commonDates={{
                          currentDate: format(new Date(), 'yyyy-MM-dd'),
                          startDate: progress.start_date || format(new Date(), 'yyyy-MM-dd'),
                          endDate: progress.end_date || format(new Date(), 'yyyy-MM-dd')
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-2xl shadow-lg p-8 border border-gray-100">
                <div className="text-center">
                  <Award className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <h2 className="text-2xl font-bold text-gray-900">Certificate Not Available</h2>
                  <p className="text-gray-600 mt-2">Please ensure all tasks are completed and internship duration has ended.</p>
                </div>
              </div>
            )}

  // Outside click handler for notifications dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const bell = document.querySelector('.bell-icon');
      const dropdown = document.querySelector('.notification-dropdown');
      if (bell && !bell.contains(event.target as Node) && dropdown && !dropdown.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    };

    if (showNotifications) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showNotifications]);

  // Menu items configuration
  const adminMenuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Home },
    { id: 'interns', label: 'Manage Interns', icon: Users },
    { id: 'tasks', label: 'Tasks', icon: ClipboardList },
    { id: 'meetings', label: 'Meetings', icon: VideoIcon },
    { id: 'files', label: 'Files & Resources', icon: FolderOpen },
    { id: 'chat', label: 'Chat', icon: Send },
    { id: 'notifications', label: 'Notifications', icon: Bell },
  ];


  const internMenuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Home },
    { id: 'tasks', label: 'My Tasks', icon: ClipboardList },
    { id: 'meetings', label: 'Meetings', icon: VideoIcon },
    { id: 'files', label: 'Resources', icon: FolderOpen },
    { id: 'chat', label: 'Chat', icon: Send },
    { id: 'progress', label: 'Progress', icon: TrendingUp },
    { id: 'certificate', label: 'Certificate', icon: Award },
  ];

  const menuItems = user?.role === 'Admin' ? adminMenuItems : internMenuItems;

  const downloadPDF = async () => {
    const certificateElement = document.getElementById('certificate');
    if (!certificateElement) return;

    try {
      const canvas = await html2canvas(certificateElement, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('portrait', 'mm', 'a4');

      const imgWidth = 210;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);
      pdf.save('internship-certificate.pdf');
    } catch (error) {
      console.error('Error generating PDF:', error);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  useEffect(() => {
    if (user && !user.role) {
      navigate('/complete-profile');
    }
  }, [user, navigate]);

  const fetchData = useCallback(async () => {
    if (!user?.role) return;

    setIsLoading(true);
    try {
      const promises = [];

      if (user.role === 'Intern') {
        setTasksLoading(true);
        promises.push(
          fetch('/api/intern/tasks', { credentials: 'include' })
            .then(res => res.json())
            .then(data => {
              if (Array.isArray(data)) { setTasks(data); }
              else { console.error("API response for intern tasks is not an array:", data); }
            })
            .catch(err => console.error('Tasks error:', err))
            .finally(() => setTasksLoading(false))
        );

        setMeetingsLoading(true);
        promises.push(
          fetch('/api/intern/meetings', { credentials: 'include' })
            .then(res => res.json())
            .then(data => {
              if (Array.isArray(data)) {
                // Clear previous meetings before setting new ones to prevent duplicates
                setMeetings([]);
                setTimeout(() => setMeetings(data), 0);
              }
              else { console.error("API response for intern meetings is not an array:", data); }
            })
            .catch(err => console.error('Meetings error:', err))
            .finally(() => setMeetingsLoading(false))
        );

        setFilesLoading(true);
        promises.push(
          fetch('/api/files/my', { credentials: 'include' })
            .then(res => res.json())
            .then(data => {
              if (Array.isArray(data)) {
                const filesWithUrls = data.map((file: any) => ({
                  ...file,
                  file_url: `/api/files/download/${file.id}`
                }));
                setSharedFiles(filesWithUrls);
              } else {
                console.error("API response for intern files is not an array:", data);
              }
            })
            .catch(err => console.error('Shared files error:', err))
            .finally(() => setFilesLoading(false))
        );

        setProgressLoading(true);
        promises.push(
          fetch('/api/intern/progress', { credentials: 'include' })
            .then(res => res.json())
            .then(data => {
              if (data && typeof data === 'object') {
                const fixedData = {
                  ...data,
                  duration_months: Number(data.duration_months) || 0,
                  total_tasks: Number(data.total_tasks) || 0,
                  completed_tasks: Number(data.completed_tasks) || 0,
                  remaining_days: Number(data.remaining_days) || 0,
                  progress_percentage: Number(data.progress_percentage) || 0,
                  task_completion_percentage: Number(data.task_completion_percentage) || 0,
                };
                setProgress(fixedData);
              } else {
                console.error("API response for intern progress is not an object:", data);
              }
            })
            .catch(err => console.error('Progress error:', err))
            .finally(() => setProgressLoading(false))
        );

        promises.push(
          fetch('/api/intern/notifications', { credentials: 'include' })
            .then(res => res.json())
            .then(data => {
              if (Array.isArray(data)) { setNotifications(data); }
              else { console.error("API response for intern notifications is not an array:", data); }
            })
            .catch(err => console.error('Notifications error:', err))
        );
      } else if (user.role === 'Admin') {
        setTasksLoading(true);
        promises.push(
          fetch('/api/admin/tasks', { credentials: 'include' })
            .then(res => res.json())
            .then(data => {
              if (Array.isArray(data)) { setTasks(data); }
              else { console.error("API response for admin tasks is not an array:", data); }
            })
            .catch(err => console.error('Admin tasks error:', err))
            .finally(() => setTasksLoading(false))
        );

        setMeetingsLoading(true);
        promises.push(
          fetch('/api/admin/meetings', { credentials: 'include' })
            .then(res => res.json())
            .then(data => {
              if (Array.isArray(data)) {
                // Clear previous meetings before setting new ones to prevent duplicates
                setMeetings([]);
                setTimeout(() => setMeetings(data), 0);
              }
              else { console.error("API response for admin meetings is not an array:", data); }
            })
            .catch(err => console.error('Admin meetings error:', err))
            .finally(() => setMeetingsLoading(false))
        );

        promises.push(
          fetch('/api/admin/interns', { credentials: 'include' })
            .then(res => res.json())
            .then(data => {
              if (Array.isArray(data)) { setInterns(data); }
              else { console.error("API response for admin interns is not an array:", data); }
            })
            .catch(err => console.error('Interns error:', err))
        );

        setInternsLoading(true);
        promises.push(
            fetch('/api/admin/intern-details', { credentials: 'include' })
                .then(res => res.json())
                .then(data => {
                  if (Array.isArray(data)) { setInternDetails(data); }
                  else { console.error("API response for intern details is not an array:", data); }
                })
                .catch(err => console.error('Intern details error:', err))
                .finally(() => setInternsLoading(false))
        );

        setFilesLoading(true);
        promises.push(
            fetch('/api/files/all', { credentials: 'include' })
                .then(res => res.json())
                .then(data => {
                  if (Array.isArray(data)) {
                    const filesWithUrls = data.map((file: any) => ({
                      ...file,
                      file_url: `/api/files/download/${file.id}`
                    }));
                    setSharedFiles(filesWithUrls);
                  } else {
                    console.error("API response for admin files is not an array:", data);
                  }
                })
                .catch(err => console.error('Shared files error:', err))
                .finally(() => setFilesLoading(false))
        );

        promises.push(
          fetch('/api/admin/notifications', { credentials: 'include' })
            .then(res => res.json())
            .then(data => {
              if (Array.isArray(data)) { setNotifications(data); }
              else { console.error("API response for admin notifications is not an array:", data); }
            })
            .catch(err => console.error('Admin notifications error:', err))
        );
      }
      await Promise.all(promises);
    } catch (error) {
      console.error('Dashboard data fetch error:', error);
    } finally {
      setIsLoading(false);
    }
  }, [user?.role]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitStatus('Creating task...');
    try {
      const response = await fetch('/api/admin/tasks', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify(taskForm) });
      if (response.ok) {
        setSubmitStatus('Task created successfully!');
        setTaskForm({ title: '', description: '', deadline: '', assigned_to: '' });
        setShowTaskForm(false);
        fetchData();
        setTimeout(() => setSubmitStatus(''), 3000);
      } else {
        const error = await response.json();
        setSubmitStatus(error.error || 'Failed to create task');
      }
    } catch (error) {
      console.error('Create task error:', error);
      setSubmitStatus('Failed to create task');
    }
  };

  const handleCreateMeeting = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitStatus('Creating meeting...');
    try {
      const response = await fetch('/api/admin/meetings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify(meetingForm) });
      if (response.ok) {
        setSubmitStatus('Meeting created successfully!');
        setMeetingForm({ title: '', meeting_link: '', date_time: '', description: '' });
        setShowMeetingForm(false);
        fetchData();
        setTimeout(() => setSubmitStatus(''), 3000);
      } else {
        const error = await response.json();
        setSubmitStatus(error.error || 'Failed to create meeting');
      }
    } catch (error) {
      console.error('Create meeting error:', error);
      setSubmitStatus('Failed to create meeting');
    }
  };

  const handleSetDuration = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitStatus('Setting duration...');
    try {
      const response = await fetch('/api/admin/set-duration', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify(durationForm) });
      const responseData = await response.json();
      if (response.ok) {
        setSubmitStatus(responseData.message || 'Duration set successfully!');
        setDurationForm({ intern_id: '', duration_months: '' });
        setShowDurationForm(false);
        setTimeout(() => setSubmitStatus(''), 3000);
      } else {
        setSubmitStatus(responseData.error || 'Failed to set duration');
      }
    } catch (error) {
      console.error('Set duration error:', error);
      setSubmitStatus('Failed to set duration');
    }
  };
    
  const handleShareFile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fileToShare) {
        setSubmitStatus('Please select a file to share.');
        return;
    }
    if (!selectedInternId) {
        setSubmitStatus('Please select an intern or "All Interns".');
        return;
    }

    setSubmitStatus('Sharing file...');
    setIsUploading(true);
    setUploadProgress(0);

    try {
        const formData = new FormData();
        formData.append('file', fileToShare);
        formData.append('intern_id', selectedInternId);

        const xhr = new XMLHttpRequest();

        xhr.upload.addEventListener('progress', (event) => {
            if (event.lengthComputable) {
                const percentComplete = Math.round((event.loaded / event.total) * 100);
                setUploadProgress(percentComplete);
            }
        });

        xhr.addEventListener('load', () => {
            if (xhr.status === 200) {
                setSubmitStatus('File shared successfully!');
                setFileToShare(null);
                setSelectedInternId('');
                setShowShareFileForm(false);
                setUploadProgress(100);
                fetchData();
                setTimeout(() => {
                    setSubmitStatus('');
                    setUploadProgress(0);
                    setIsUploading(false);
                }, 3000);
            } else {
                try {
                    const error = JSON.parse(xhr.responseText);
                    setSubmitStatus(error.error || 'Failed to share file');
                } catch {
                    setSubmitStatus('Failed to share file');
                }
                setIsUploading(false);
                setUploadProgress(0);
            }
        });

        xhr.addEventListener('error', () => {
            console.error('Share file error:', xhr.statusText);
            setSubmitStatus('An error occurred while sharing the file.');
            setIsUploading(false);
            setUploadProgress(0);
        });

        xhr.open('POST', '/api/files/upload');
        xhr.withCredentials = true;
        xhr.send(formData);
    } catch (error) {
        console.error('Share file error:', error);
        setSubmitStatus('An error occurred while sharing the file.');
        setIsUploading(false);
        setUploadProgress(0);
    }
  };

  const handleSubmitTask = async (taskId: number, file?: File) => {
    setUploadStatus('Submitting task...');
    try {
      const formData = new FormData();
      formData.append('task_id', taskId.toString());
      if (file) {
        formData.append('submission', file);
      }
      const response = await fetch('/api/intern/submit-task', { method: 'POST', credentials: 'include', body: formData });
      if (response.ok) {
        const result = await response.json();
        setUploadStatus(result.message);
        fetchData();
        const task = tasks.find(t => t.id === taskId);
        if (task) {
          sendNotificationToAdmin(user?.name + ' submitted task: ' + task.title);
        }
        setTimeout(() => setUploadStatus(''), 3000);
      } else {
        const error = await response.json();
        setUploadStatus(error.error || 'Failed to submit task');
      }
    } catch (error) {
      console.error('Submit task error:', error);
      setUploadStatus('Failed to submit task');
    }
  };

  const sendNotification = async (internId: number, message: string) => {
    setSubmitStatus('Sending notification...');
    try {
      const response = await fetch('/api/admin/send-notification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ intern_id: internId, message })
      });
      if (response.ok) {
        setSubmitStatus('Notification sent successfully!');
        setTimeout(() => setSubmitStatus(''), 3000);
      } else {
        setSubmitStatus('Failed to send notification');
      }
    } catch (error) {
      console.error('Send notification error:', error);
      setSubmitStatus('Failed to send notification');
    }
  };

  const sendNotificationToAdmin = async (message: string) => {
    try {
      const response = await fetch('/api/intern/send-notification-to-admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ message })
      });
      if (response.ok) {
        console.log('Notification sent to admin');
      } else {
        console.error('Failed to send notification to admin');
      }
    } catch (error) {
      console.error('Send notification to admin error:', error);
    }
  };

  const clearAllNotifications = async () => {
    try {
      const response = await fetch('/api/intern/notifications/clear-all', {
        method: 'DELETE',
        credentials: 'include'
      });
      if (response.ok) {
        setNotifications([]);
        setSubmitStatus('All notifications cleared permanently');
        setTimeout(() => setSubmitStatus(''), 3000);
      } else {
        setSubmitStatus('Failed to clear notifications');
      }
    } catch (error) {
      console.error('Clear notifications error:', error);
      setSubmitStatus('Failed to clear notifications');
    }
  };

  const handleDeleteFile = async (fileId: number) => {
    if (!confirm('Are you sure you want to delete this file? This action cannot be undone.')) {
      return;
    }

    setSubmitStatus('Deleting file...');
    try {
      const response = await fetch(`/api/files/delete/${fileId}`, {
        method: 'DELETE',
        credentials: 'include'
      });

      if (response.ok) {
        setSubmitStatus('File deleted successfully!');
        fetchData(); // Refresh the file list
        setTimeout(() => setSubmitStatus(''), 3000);
      } else {
        const error = await response.json();
        setSubmitStatus(error.error || 'Failed to delete file');
      }
    } catch (error) {
      console.error('Delete file error:', error);
      setSubmitStatus('Failed to delete file');
    }
  };

  const handleDeleteMeeting = async (meetingId: number) => {
    if (!confirm('Are you sure you want to delete this meeting? This action cannot be undone.')) {
      return;
    }

    setSubmitStatus('Deleting meeting...');
    try {
      const response = await fetch(`/api/admin/meetings/${meetingId}`, {
        method: 'DELETE',
        credentials: 'include'
      });

      if (response.ok) {
        setSubmitStatus('Meeting deleted successfully!');
        fetchData(); // Refresh the meetings list
        setTimeout(() => setSubmitStatus(''), 3000);
      } else {
        const error = await response.json();
        setSubmitStatus(error.error || 'Failed to delete meeting');
      }
    } catch (error) {
      console.error('Delete meeting error:', error);
      setSubmitStatus('Failed to delete meeting');
    }
  };

  const handleViewSubmission = async (submissionId: number) => {
    try {
      const response = await fetch(`/api/admin/download-submission/${submissionId}`, {
        credentials: 'include'
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `submission_${submissionId}`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      } else {
        const error = await response.json();
        setSubmitStatus(error.error || 'Failed to download submission');
        setTimeout(() => setSubmitStatus(''), 3000);
      }
    } catch (error) {
      console.error('Download submission error:', error);
      setSubmitStatus('Failed to download submission');
      setTimeout(() => setSubmitStatus(''), 3000);
    }
  };

  const handleDownloadFile = async (fileId: number, fileName: string) => {
    try {
      const response = await fetch(`/api/files/download/${fileId}`, {
        credentials: 'include'
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      } else {
        const error = await response.json();
        setSubmitStatus(error.error || 'Failed to download file');
        setTimeout(() => setSubmitStatus(''), 3000);
      }
    } catch (error) {
      console.error('Download file error:', error);
      setSubmitStatus('Failed to download file');
      setTimeout(() => setSubmitStatus(''), 3000);
    }
  };

  const getFileIcon = (fileName: string) => {
    const extension = fileName.split('.').pop()?.toLowerCase();
    if (['jpg', 'jpeg', 'png', 'gif', 'svg'].includes(extension || '')) {
      return <Image className="w-5 h-5 text-pink-500" />;
    } else if (['mp4', 'avi', 'mov', 'wmv'].includes(extension || '')) {
      return <Video className="w-5 h-5 text-red-500" />;
    } else if (extension === 'pdf') {
      return <FileText className="w-5 h-5 text-red-600" />;
    }
    return <FileText className="w-5 h-5 text-gray-500" />;
  };

  const renderLoadingSpinner = () => (
    <div className="flex items-center justify-center py-8">
      <Loader className="h-8 w-8 animate-spin text-purple-600" />
      <span className="ml-2 text-gray-600">Loading...</span>
    </div>
  );

  const renderSidebar = () => (
    <div className={`fixed inset-y-0 left-0 z-50 w-64 bg-primary-900 text-white transform transition-transform duration-300 ease-in-out md:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
      <div className="flex items-center justify-between p-6 border-b border-primary-800">
        <h2 className="text-xl font-bold bg-gradient-to-r from-primary-400 to-accent-400 bg-clip-text text-transparent">
          Internship Portal
        </h2>
        <button
          onClick={() => setSidebarOpen(false)}
          className="md:hidden p-2 rounded-lg hover:bg-primary-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="mt-6 px-4">
        {menuItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => {
                setActivePage(item.id);
                setSidebarOpen(false); // Close sidebar on mobile after selection
              }}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl mb-2 transition-all duration-200 ${
                activePage === item.id
                  ? 'bg-gradient-to-r from-primary-600 to-accent-500 shadow-lg shadow-primary-500/30'
                  : 'hover:bg-primary-800/60 hover:translate-x-1'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="font-medium">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-primary-800">
        <div className="flex items-center space-x-3 mb-4">
          <div className="w-10 h-10 bg-gradient-to-r from-primary-600 to-accent-500 rounded-full flex items-center justify-center">
            <User className="w-6 h-6 text-white" />
          </div>
          <div>
            <p className="font-semibold text-sm">{user?.name}</p>
            <p className="text-xs text-primary-300">{user?.role}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full px-4 py-2 bg-accent-600 hover:bg-accent-700 rounded-lg transition-colors text-sm font-medium"
        >
          Logout
        </button>
      </div>
    </div>
  );

  const renderHeader = () => (
    <div className="bg-white shadow-sm border-b border-gray-200 px-6 py-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => setSidebarOpen(true)}
            className="md:hidden p-2 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>
          <h1 className="text-2xl font-bold text-gray-900 capitalize">{activePage.replace('-', ' ')}</h1>
        </div>
        <div className="flex items-center space-x-4">
          <div className="relative">
            <Bell className="w-6 h-6 text-gray-600 bell-icon" onClick={() => setShowNotifications(!showNotifications)} />
            <span className="absolute -top-2 -right-2 w-5 h-5 bg-pink-500 text-white text-xs rounded-full flex items-center justify-center">
              {notifications.length}
            </span>
            <div className={`absolute right-0 top-full mt-2 w-80 bg-white border border-gray-200 rounded-lg shadow-lg z-50 notification-dropdown ${showNotifications ? 'block' : 'hidden'}`}>
              <div className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-semibold text-gray-900">Notifications</h4>
                  {notifications.length > 0 && (
                    <button
                      onClick={clearAllNotifications}
                      className="text-xs text-red-600 hover:text-red-800 font-medium"
                    >
                      Clear All
                    </button>
                  )}
                </div>
                {notifications.length === 0 ? <p className="text-gray-500">No notifications</p> : notifications.map(notif => <div key={notif.id} className="border-b border-gray-100 pb-2 mb-2 last:border-b-0">
                  <p className="text-sm text-gray-700">{notif.message || 'No message content'}</p>
                  <p className="text-xs text-gray-500">From: {notif.sender}</p>
                </div>)}
              </div>
            </div>
          </div>
          <div className="text-sm text-gray-600">{format(new Date(), 'MMM dd, yyyy')}</div>
        </div>
      </div>
    </div>
  );

  const renderStatCards = () => {
    const stats = user?.role === 'Admin' 
      ? [
          { label: 'Total Interns', value: interns.length, icon: Users, color: 'from-purple-500 to-indigo-600' },
          { label: 'Active Tasks', value: tasks.length, icon: ClipboardList, color: 'from-pink-500 to-orange-500' },
          { label: 'Meetings Today', value: meetings.filter(m => format(new Date(m.date_time), 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd')).length, icon: Calendar, color: 'from-green-500 to-teal-500' },
          { label: 'Pending Reviews', value: tasks.filter(t => t.status === 'submitted').length, icon: Eye, color: 'from-yellow-500 to-amber-500' },
        ]
      : [
          { label: 'Total Tasks', value: progress.total_tasks || 0, icon: Target, color: 'from-purple-500 to-indigo-600' },
          { label: 'Completed', value: progress.completed_tasks || 0, icon: CheckCircle, color: 'from-purple-500 to-indigo-600' },
          { label: 'Days Left', value: progress.remaining_days || 0, icon: Clock, color: 'from-purple-500 to-indigo-600' },
          { label: 'Progress', value: `${progress.progress_percentage || 0}%`, icon: TrendingUp, color: 'from-purple-500 to-indigo-600' },
        ];

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {stats.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <div key={index} className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 mb-1">{stat.label}</p>
                  <p className="text-3xl font-bold text-gray-900">{stat.value}</p>
                </div>
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-r ${stat.color} flex items-center justify-center shadow-lg`}>
                    <Icon className="w-6 h-6 text-white" />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const renderProgressBar = () => {
    if (!progress.internship_set) {
      return (
        <div className="bg-yellow-50 border border-yellow-200 rounded-2xl p-6 mb-6">
          <div className="flex items-center">
            <AlertCircle className="w-6 h-6 text-yellow-600 mr-3" />
            <div>
              <h3 className="font-semibold text-yellow-800">Internship Duration Not Set</h3>
              <p className="text-yellow-700">{progress.message}</p>
            </div>
          </div>
        </div>
      );
    }
    return (
        <div className="bg-white rounded-2xl p-8 border border-gray-200 shadow-lg mb-6">
            <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-gray-900">Internship Progress</h3>
                <div className="text-sm font-medium text-gray-600">{progress.remaining_days} days remaining</div>
            </div>
            <div className="space-y-6">
                <div>
                    <div className="flex justify-between text-sm font-medium text-gray-700 mb-2">
                        <span>Time Progress</span>
                        <span>{progress.progress_percentage}%</span>
                    </div>
            <div className="w-full bg-gray-200 rounded-full h-4 overflow-hidden">
                <div 
                    className="bg-gradient-to-r from-purple-500 to-indigo-600 h-4 rounded-full transition-all duration-1000"
                    style={{ width: `${progress.progress_percentage}%` }}
                />
            </div>
                </div>
                <div>
                    <div className="flex justify-between text-sm font-medium text-gray-700 mb-2">
                        <span>Tasks Completed</span>
                        <span>{progress.completed_tasks}/{progress.total_tasks}</span>
                    </div>
            <div className="w-full bg-gray-200 rounded-full h-4 overflow-hidden">
                <div 
                    className="bg-gradient-to-r from-purple-500 to-indigo-600 h-4 rounded-full transition-all duration-1000"
                    style={{ width: `${progress.task_completion_percentage}%` }}
                />
            </div>
                </div>
                <div className="grid grid-cols-3 gap-4 mt-6 text-center">
                    <div>
                <div className="text-2xl font-bold text-indigo-600">{progress.duration_months}</div>
                <div className="text-xs text-gray-600">Months</div>
            </div>
            <div>
                <div className="text-2xl font-bold text-indigo-600">{progress.completed_tasks}</div>
                <div className="text-xs text-gray-600">Tasks Done</div>
            </div>
            <div>
                <div className="text-2xl font-bold text-indigo-600">{progress.remaining_days}</div>
                <div className="text-xs text-gray-600">Days Left</div>
            </div>
                </div>
            </div>
        </div>
    );
  };

  const renderContent = () => {
    switch (activePage) {
      case 'dashboard':
        return (
          <div className="space-y-8">
            {renderStatCards()}
            
            {user?.role === 'Intern' && renderProgressBar()}

            <div className="grid md:grid-cols-2 gap-8">
              <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
                <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center">
                  <ClipboardList className="w-5 h-5 mr-2 text-purple-600" />
                  Recent Tasks
                </h3>
                <div className="space-y-3">
                  {tasks.slice(0, 3).map(task => (
                    <div key={task.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div>
                        <p className="font-medium text-gray-900">{task.title}</p>
                        <p className="text-sm text-gray-600">Due: {format(new Date(task.deadline), 'MMM dd')}</p>
                      </div>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        task.status === 'submitted' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                      }`}>
                        {task.status === 'submitted' ? 'Submitted' : 'Pending'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
                <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center">
                  <Calendar className="w-5 h-5 mr-2 text-pink-600" />
                  Upcoming Meetings
                </h3>
                <div className="space-y-3">
                  {meetings.slice(0, 3).map(meeting => (
                    <div key={meeting.id} className="p-3 bg-gray-50 rounded-lg">
                      <p className="font-medium text-gray-900">{meeting.title}</p>
                      <p className="text-sm text-gray-600">{format(new Date(meeting.date_time), 'MMM dd, HH:mm')}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        );

      case 'interns':
        return user?.role === 'Admin' ? (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
              <h3 className="text-xl font-bold text-gray-900 mb-6">Interns Overview</h3>
              {internsLoading ? renderLoadingSpinner() : (
                internDetails.length === 0 ? (
                  <div className="text-center py-8">
                    <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-500">No intern details to display.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {internDetails.map((intern) => (
                      <div key={intern.id} className="border border-gray-200 rounded-xl">
                        <button 
                          onClick={() => setExpandedIntern(expandedIntern === intern.id ? null : intern.id)} 
                          className="w-full flex items-center justify-between p-4 text-left hover:bg-gray-50 transition-colors rounded-xl"
                        >
                          <div className="flex-1">
                            <h4 className="font-semibold text-gray-900">{intern.name}</h4>
                            <p className="text-sm text-gray-500">{intern.email}</p>
                          </div>
                          <div className="flex items-center space-x-4 ml-4">
                            <span className="text-sm font-medium text-green-600 bg-green-50 px-2 py-1 rounded-full">
                              Completed: {intern.completed_count}
                            </span>
                            <span className="text-sm font-medium text-red-600 bg-red-50 px-2 py-1 rounded-full">
                              Late: {intern.late_count}
                            </span>
                            <span className="text-sm font-medium text-orange-600 bg-orange-50 px-2 py-1 rounded-full">
                              Pending: {intern.pending_count}
                            </span>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                sendNotification(intern.id, `Please complete your pending tasks. You have ${intern.pending_count} tasks remaining.`);
                              }}
                              className="flex items-center px-3 py-1 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors text-sm"
                            >
                              <Bell className="w-4 h-4 mr-1" />
                              Notify
                            </button>
                            {expandedIntern === intern.id ? <ChevronUp className="w-5 h-5 text-gray-600" /> : <ChevronDown className="w-5 h-5 text-gray-600" />}
                          </div>
                        </button>
                        {expandedIntern === intern.id && (
                          <div className="p-4 border-t border-gray-200 bg-gray-50 rounded-b-xl">
                            <h5 className="font-semibold mb-2 text-gray-800">Task Details:</h5>
                            {intern.tasks.length > 0 ? (
                              <div className="space-y-2">
                                {intern.tasks.map(task => (
                                  <div key={task.id} className="flex justify-between items-center p-3 bg-white rounded-lg text-sm">
                                    <span className="text-gray-700 font-medium">{task.title}</span>
                                    <div className="flex items-center space-x-2">
{task.status === 'submitted' ? (
  <>
    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
      task.submission_status === 'late' 
        ? 'bg-red-100 text-red-800' 
        : 'bg-green-100 text-green-800'
    }`}>
      {task.submission_status === 'late' ? 'Submitted Late' : 'On Time'}
    </span>
    <button
      onClick={() => handleViewSubmission(task.submission_id!)}
      className="flex items-center px-2 py-1 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors text-xs"
    >
      <Eye className="w-3 h-3 mr-1" />
      View Submission
    </button>
  </>
) : isAfter(new Date(), new Date(task.deadline)) ? (
                                        <span className="px-2 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-800">
                                          Overdue
                                        </span>
                                      ) : (
                                        <span className="px-2 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">
                                          Pending
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="text-sm text-gray-500">No tasks assigned to this intern yet.</p>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )
              )}
            </div>
          </div>
        ) : null;

      case 'tasks':
        return (
          <div className="space-y-6">
            {user?.role === 'Admin' && (
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-gray-900">Task Management</h2>
                <button
                  onClick={() => setShowTaskForm(true)}
                  className="flex items-center px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-500 text-white rounded-xl hover:from-purple-700 hover:to-pink-600 transition-all duration-200 shadow-lg"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Create Task
                </button>
              </div>
            )}

            {showTaskForm && (
              <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
                <h3 className="text-lg font-bold text-gray-900 mb-6">Create New Task</h3>
                <form onSubmit={handleCreateTask} className="space-y-4">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Title</label>
                      <input 
                        type="text" 
                        value={taskForm.title} 
                        onChange={(e) => setTaskForm({...taskForm, title: e.target.value})}
                        className="w-full border border-gray-300 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-colors"
                        required 
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Assign To</label>
                      <select 
                        value={taskForm.assigned_to} 
                        onChange={(e) => setTaskForm({...taskForm, assigned_to: e.target.value})}
                        className="w-full border border-gray-300 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500"
                      >
                        <option value="">All Interns</option>
                        {interns.map((intern) => (
                          <option key={intern.id} value={intern.id}>{intern.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                    <textarea 
                      value={taskForm.description} 
                      onChange={(e) => setTaskForm({...taskForm, description: e.target.value})}
                      className="w-full border border-gray-300 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500"
                      rows={3} 
                      required 
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Deadline</label>
                    <input 
                      type="datetime-local" 
                      value={taskForm.deadline} 
                      onChange={(e) => setTaskForm({...taskForm, deadline: e.target.value})}
                      className="w-full border border-gray-300 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500"
                      required 
                    />
                  </div>
                  <div className="flex space-x-4 pt-4">
                    <button 
                      type="submit" 
                      className="px-6 py-2 bg-purple-600 text-white rounded-xl hover:bg-purple-700 transition-colors"
                    >
                      Create Task
                    </button>
                    <button 
                      type="button" 
                      onClick={() => setShowTaskForm(false)}
                      className="px-6 py-2 bg-gray-300 text-gray-700 rounded-xl hover:bg-gray-400 transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}

            <div className="bg-white rounded-2xl shadow-lg overflow-hidden border border-gray-100">
              <div className="p-6 border-b border-gray-200">
                <h3 className="text-lg font-bold text-gray-900">
                  {user?.role === 'Admin' ? 'All Tasks' : 'My Tasks'}
                </h3>
              </div>
              <div className="p-6 space-y-4">
                {tasksLoading ? renderLoadingSpinner() : (
                  tasks.length === 0 ? (
                    <div className="text-center py-8">
                      <Target className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                      <p className="text-gray-500">No tasks available.</p>
                    </div>
                  ) : (
                    tasks.map((task) => (
                      <div key={task.id} className="border border-gray-200 rounded-xl p-4 hover:shadow-md transition-all duration-200 hover:border-purple-300">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h4 className="font-semibold text-gray-900 mb-2">{task.title}</h4>
                            <p className="text-gray-600 mb-3">{task.description}</p>
                            <div className="flex items-center space-x-4 text-sm text-gray-500">
                              <span className="flex items-center">
                                <Clock className="w-4 h-4 mr-1" />
                                Due: {format(new Date(task.deadline), 'MMM dd, yyyy HH:mm')}
                              </span>
                              <span>By: {task.created_by_name}</span>
                            </div>
                          </div>
                          <div className="ml-4 flex flex-col items-end space-y-2">
                            {task.status === 'submitted' ? (
                              <div className="flex items-center space-x-2">
                                <span className={`flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                                  task.submission_status === 'late' 
                                    ? 'bg-red-100 text-red-800' 
                                    : 'bg-green-100 text-green-800'
                                }`}>
                                  <CheckCircle className="w-4 h-4 mr-1" />
                                  {task.submission_status === 'late' ? 'Late' : 'On Time'}
                                </span>
                                {user?.role === 'Admin' && (
                                  <button className="flex items-center px-3 py-1 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors text-sm">
                                    <Eye className="w-4 h-4 mr-1" />
                                    View Submission
                                  </button>
                                )}
                              </div>
                            ) : (
                              <div className="flex items-center space-x-2">
                                {user?.role === 'Intern' && (
                                  <>
                                    <input 
                                      type="file" 
                                      id={`file-${task.id}`} 
                                      className="hidden" 
                                      onChange={(e) => { 
                                        const file = e.target.files?.[0]; 
                                        if (file) { 
                                          handleSubmitTask(task.id, file); 
                                        } 
                                      }} 
                                    />
                                    <label 
                                      htmlFor={`file-${task.id}`} 
                                      className="cursor-pointer flex items-center px-3 py-1 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors text-sm"
                                    >
                                      <Upload className="w-4 h-4 mr-1" />
                                      Submit
                                    </label>
                                  </>
                                )}
                                {user?.role === 'Admin' && (
                                  <button
                                    onClick={() => {
                                      const message = `from admin\n\ndear intern, complete the task "${task.title}" as soon as possible\n\n- thank you`;
                                      // Note: internId should be task.assigned_to_id, but using placeholder for now
                                      sendNotification(1, message);
                                    }}
                                    className="flex items-center px-3 py-1 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors text-sm"
                                  >
                                    <Bell className="w-4 h-4 mr-1" />
                                    Remind
                                  </button>
                                )}
                              </div>
                            )}
                            {isAfter(new Date(), new Date(task.deadline)) && task.status === 'pending' && (
                              <span className="text-red-600 text-xs font-medium bg-red-50 px-2 py-1 rounded-full">
                                Overdue
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))
                  )
                )}
              </div>
            </div>
          </div>
        );

      case 'meetings':
        return (
          <div className="space-y-6">
            {user?.role === 'Admin' && (
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-gray-900">Meeting Management</h2>
                <button
                  onClick={() => setShowMeetingForm(true)}
                  className="flex items-center px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-500 text-white rounded-xl hover:from-purple-700 hover:to-pink-600 transition-all duration-200 shadow-lg"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Schedule Meeting
                </button>
              </div>
            )}

            {showMeetingForm && (
              <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
                <h3 className="text-lg font-bold text-gray-900 mb-6">Schedule New Meeting</h3>
                <form onSubmit={handleCreateMeeting} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Meeting Title</label>
                    <input 
                      type="text" 
                      value={meetingForm.title} 
                      onChange={(e) => setMeetingForm({...meetingForm, title: e.target.value})}
                      className="w-full border border-gray-300 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500"
                      required 
                    />
                  </div>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Meeting Link</label>
                      <input 
                        type="url" 
                        value={meetingForm.meeting_link} 
                        onChange={(e) => setMeetingForm({...meetingForm, meeting_link: e.target.value})}
                        className="w-full border border-gray-300 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500"
                        placeholder="https://zoom.us/j/..." 
                        required 
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Date & Time</label>
                      <input 
                        type="datetime-local" 
                        value={meetingForm.date_time} 
                        onChange={(e) => setMeetingForm({...meetingForm, date_time: e.target.value})}
                        className="w-full border border-gray-300 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500"
                        required 
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Description (Optional)</label>
                    <textarea 
                      value={meetingForm.description} 
                      onChange={(e) => setMeetingForm({...meetingForm, description: e.target.value})}
                      className="w-full border border-gray-300 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500"
                      rows={2} 
                    />
                  </div>
                  <div className="flex space-x-4">
                    <button 
                      type="submit" 
                      className="px-6 py-2 bg-purple-600 text-white rounded-xl hover:bg-purple-700 transition-colors"
                    >
                      Schedule Meeting
                    </button>
                    <button 
                      type="button" 
                      onClick={() => setShowMeetingForm(false)}
                      className="px-6 py-2 bg-gray-300 text-gray-700 rounded-xl hover:bg-gray-400 transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}

            <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
              <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center">
                <Calendar className="w-6 h-6 mr-2 text-pink-600" />
                {user?.role === 'Admin' ? 'All Meetings' : 'Upcoming Meetings'}
              </h3>
              {meetingsLoading ? renderLoadingSpinner() : (
                meetings.length === 0 ? (
                  <div className="text-center py-8">
                    <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-500">No meetings scheduled.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {meetings.map((meeting) => (
                      <div key={meeting.id} className="border border-gray-200 rounded-xl p-4 hover:shadow-md transition-shadow">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h4 className="font-semibold text-gray-900 mb-2">{meeting.title}</h4>
                            {meeting.description && (
                              <p className="text-gray-600 mb-3">{meeting.description}</p>
                            )}
                            <div className="flex items-center text-sm text-gray-500">
                              <Clock className="w-4 h-4 mr-1" />
                              {format(new Date(meeting.date_time), 'MMM dd, yyyy HH:mm')}
                            </div>
                          </div>
                          <a 
                            href={meeting.meeting_link} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="flex items-center px-4 py-2 bg-purple-600 text-white rounded-xl hover:bg-purple-700 transition-colors"
                          >
                            <LinkIcon className="w-4 h-4 mr-2" />
                            Join Meeting
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              )}
            </div>
          </div>
        );

      case 'files':
        return (
          <div className="space-y-6">
            {user?.role === 'Admin' && (
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-gray-900">File Management</h2>
                <div className="flex space-x-3">
                  <button
                    onClick={() => setShowShareFileForm(true)}
                    className="flex items-center px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-500 text-white rounded-xl hover:from-purple-700 hover:to-pink-600 transition-all duration-200 shadow-lg"
                  >
                    <Share2 className="w-4 h-4 mr-2" />
                    Share File
                  </button>
                  <button
                    onClick={() => setShowDurationForm(true)}
                    className="flex items-center px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-500 text-white rounded-xl hover:from-purple-700 hover:to-pink-600 transition-all duration-200 shadow-lg"
                  >
                    <Clock className="w-4 h-4 mr-2" />
                    Set Duration
                  </button>
                </div>
              </div>
            )}

            {showShareFileForm && (
              <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
                <h3 className="text-lg font-bold text-gray-900 mb-6">Share File with Interns</h3>
                <form onSubmit={handleShareFile} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Select Intern</label>
                    <select
                      value={selectedInternId || ""}
                      onChange={(e) => setSelectedInternId(e.target.value)}
                      className="w-full border border-gray-300 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500"
                      required
                    >
                      <option value="">-- Select an Intern --</option>
                      <option value="all">All Interns (Shared/Common Files)</option>
                      {interns.map((intern) => (
                        <option key={intern.id} value={intern.id}>{intern.name} ({intern.email})</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Select File</label>
                    <input
                      type="file"
                      onChange={(e) => setFileToShare(e.target.files ? e.target.files[0] : null)}
                      className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-pink-50 file:text-pink-700 hover:file:bg-pink-100"
                      accept="image/*,video/*,.pdf,.doc,.docx,.txt"
                      required
                    />
                    {fileToShare && (
                      <p className="text-xs text-gray-500 mt-2">Selected: {fileToShare.name}</p>
                    )}
                    {isUploading && (
                      <div className="mt-4">
                        <div className="flex justify-between text-sm text-gray-600 mb-1">
                          <span>Uploading...</span>
                          <span>{uploadProgress}%</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-gradient-to-r from-purple-500 to-pink-500 h-2 rounded-full transition-all duration-300"
                            style={{ width: `${uploadProgress}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="flex space-x-4">
                    <button 
                      type="submit" 
                      className="px-6 py-2 bg-purple-600 text-white rounded-xl hover:bg-purple-700 transition-colors"
                    >
                      Share File
                    </button>
                    <button 
                      type="button" 
                      onClick={() => setShowShareFileForm(false)}
                      className="px-6 py-2 bg-gray-300 text-gray-700 rounded-xl hover:bg-gray-400 transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}

            {showDurationForm && (
              <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
                <h3 className="text-lg font-bold text-gray-900 mb-6">Set Internship Duration</h3>
                <form onSubmit={handleSetDuration} className="space-y-4">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Select Intern</label>
                      <select 
                        value={durationForm.intern_id} 
                        onChange={(e) => setDurationForm({...durationForm, intern_id: e.target.value})}
                        className="w-full border border-gray-300 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500"
                        required
                      >
                        <option value="">Choose an intern</option>
                        {interns.map((intern) => (
                          <option key={intern.id} value={intern.id}>{intern.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Duration (Months)</label>
                      <input 
                        type="number" 
                        min="1" 
                        max="12" 
                        value={durationForm.duration_months} 
                        onChange={(e) => setDurationForm({...durationForm, duration_months: e.target.value})}
                        className="w-full border border-gray-300 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500"
                        required 
                      />
                    </div>
                  </div>
                  <div className="flex space-x-4">
                    <button 
                      type="submit" 
                      className="px-6 py-2 bg-purple-600 text-white rounded-xl hover:bg-purple-700 transition-colors"
                    >
                      Set Duration
                    </button>
                    <button 
                      type="button" 
                      onClick={() => setShowDurationForm(false)}
                      className="px-6 py-2 bg-gray-300 text-gray-700 rounded-xl hover:bg-gray-400 transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}

            <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
              <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center">
                <Download className="w-6 h-6 mr-2 text-purple-600" />
                {user?.role === 'Admin' ? 'Shared Files' : 'Shared Resources'}
              </h3>
              {filesLoading ? renderLoadingSpinner() : (
                sharedFiles.length === 0 ? (
                  <div className="text-center py-8">
                    <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-500">
                      {user?.role === 'Admin' ? 'No files shared yet.' : 'No files have been shared by the admin yet.'}
                    </p>
                  </div>
                ) : (
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {sharedFiles.map((file) => (
                      <div key={file.id} className="border border-gray-200 rounded-xl p-4 hover:shadow-md transition-all duration-200 hover:border-purple-300">
                        <div className="flex items-start space-x-3">
                          {getFileIcon(file.file_name)}
                          <div className="flex-1 min-w-0">
                            <h4 className="font-medium text-gray-900 truncate">{file.file_name}</h4>
                            <p className="text-sm text-gray-500 mt-1">
                              {formatDistanceToNow(new Date(file.created_at), { addSuffix: true })}
                            </p>
                            <div className="flex space-x-2 mt-3">
                              <button
                                onClick={() => handleDownloadFile(file.id, file.file_name)}
                                className="flex items-center px-3 py-1 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors text-sm"
                              >
                                <Download className="w-4 h-4 mr-1" />
                                Download
                              </button>
                              <a
                                href={file.file_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center px-3 py-1 bg-pink-600 text-white rounded-lg hover:bg-pink-700 transition-colors text-sm"
                              >
                                <Eye className="w-4 h-4 mr-1" />
                                View
                              </a>
                              {user?.role === 'Admin' && (
                                <button
                                  onClick={() => handleDeleteFile(file.id)}
                                  className="flex items-center px-3 py-1 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm"
                                >
                                  <XCircle className="w-4 h-4 mr-1" />
                                  Delete
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              )}
            </div>
          </div>
        );

      case 'progress':
        return user?.role === 'Intern' ? (
          <div className="space-y-6">

            {progress.can_generate_certificate ? (
              <div className="bg-white rounded-2xl shadow-lg p-8 border-2 border-dashed border-purple-400">
                <div className="text-center mb-6">
                  <Award className="w-16 h-16 text-purple-600 mx-auto mb-4" />
                  <h2 className="text-2xl font-bold text-gray-900">Congratulations, {user?.name}!</h2>
                  <p className="text-gray-600 mt-2">You have successfully completed your internship. You can now download your certificate.</p>
                  <button
                    onClick={() => setActivePage('certificate')}
                    className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-500 text-white font-semibold rounded-lg hover:from-purple-700 hover:to-pink-600 transform hover:scale-105 transition-all duration-200 shadow-lg hover:shadow-xl mt-4"
                  >
                    <Download className="w-5 h-5 mr-2" />
                    Go to Certificate Page
                  </button>
                </div>
              </div>
            ) : renderProgressBar()}


            <div className="grid md:grid-cols-3 gap-6">
              <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">Task Progress</h3>
                <Target className="w-8 h-8 text-purple-600" />
                </div>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Completed Tasks</span>
                    <span className="font-semibold text-green-600">{progress.completed_tasks}/{progress.total_tasks}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-3">
                    <div 
                      className="bg-gradient-to-r from-green-500 to-emerald-500 h-3 rounded-full transition-all duration-500"
                      style={{ width: `${progress.task_completion_percentage}%` }}
                    />
                  </div>
                  <p className="text-xs text-gray-500">
                    {progress.task_completion_percentage}% of all tasks completed
                  </p>
                </div>
              </div>

              <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">Time Progress</h3>
                <Clock className="w-8 h-8 text-pink-600" />
                </div>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Days Remaining</span>
                    <span className="font-semibold text-pink-600">{progress.remaining_days} days</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-3">
                    <div 
                      className="bg-gradient-to-r from-purple-500 to-pink-500 h-3 rounded-full transition-all duration-500"
                      style={{ width: `${progress.progress_percentage}%` }}
                    />
                  </div>
                  <p className="text-xs text-gray-500">
                    {progress.progress_percentage}% of internship duration completed
                  </p>
                </div>
              </div>

              <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">Overall Score</h3>
                  <Award className="w-8 h-8 text-purple-500" />
                </div>
                <div className="text-center">
                  <div className="text-5xl font-bold text-purple-600 mb-2">
                    {Math.round((progress.task_completion_percentage + progress.progress_percentage) / 2)}%
                  </div>
                  <p className="text-sm text-gray-600">Performance Score</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
              <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center">
                <BarChart3 className="w-6 h-6 mr-2 text-purple-600" />
                Detailed Analytics
              </h3>
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <h4 className="font-semibold text-gray-800 mb-3">Task Status Breakdown</h4>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center p-3 bg-purple-50 rounded-lg">
                  <span className="text-sm text-indigo-800 font-medium">Completed Tasks</span>
                  <span className="font-semibold text-indigo-600">{progress.completed_tasks}</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-indigo-50 rounded-lg">
                  <span className="text-sm text-indigo-800 font-medium">Pending Tasks</span>
                  <span className="font-semibold text-indigo-600">{(progress.total_tasks || 0) - (progress.completed_tasks || 0)}</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-indigo-50 rounded-lg">
                  <span className="text-sm text-indigo-800 font-medium">Total Tasks</span>
                  <span className="font-semibold text-indigo-600">{progress.total_tasks}</span>
                </div>
                  </div>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-800 mb-3">Time Breakdown</h4>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center p-3 bg-pink-50 rounded-lg">
                  <span className="text-sm text-indigo-800 font-medium">Duration</span>
                  <span className="font-semibold text-indigo-600">{progress.duration_months} months</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-indigo-50 rounded-lg">
                  <span className="text-sm text-indigo-800 font-medium">Days Elapsed</span>
                  <span className="font-semibold text-indigo-600">{(progress.total_days || 0) - (progress.remaining_days || 0)}</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-indigo-50 rounded-lg">
                  <span className="text-sm text-indigo-800 font-medium">Days Remaining</span>
                  <span className="font-semibold text-indigo-600">{progress.remaining_days}</span>
                </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : null;

      case 'certificate':
        return user?.role === 'Intern' ? (
          <div className="space-y-6">
            {countdown && (
              <div className="bg-blue-50 border border-blue-200 rounded-2xl p-6">
                <div className="text-center">
                  <h3 className="text-lg font-bold text-blue-800">Time Until Certificate Eligibility</h3>
                  <p className="text-2xl font-bold text-blue-600 mt-2">{countdown}</p>
                </div>
              </div>
            )}

            <div className="bg-white rounded-2xl shadow-lg p-8 border-2 border-dashed border-purple-400">
              <div className="text-center mb-6">
                <Award className="w-16 h-16 text-purple-600 mx-auto mb-4" />
                <h2 className="text-2xl font-bold text-gray-900">Your Internship Certificate</h2>
                <p className="text-gray-600 mt-2">Your certificate is ready for download.</p>
              </div>
              <div className="flex justify-center">
                <div className="space-y-4">
                  <button
                    onClick={downloadPDF}
                    className="flex items-center px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-500 text-white rounded-xl hover:from-purple-700 hover:to-pink-600 transition-all duration-200 shadow-lg"
                  >
                    <Download className="w-5 h-5 mr-2" />
                    Download Certificate
                  </button>
                  <div id="certificate">
                    <Certificate
                      intern={{
                        name: user?.name || '',
                        domain: 'Web Development', // Default domain, should be fetched from database
                        gender: 'male', // Default gender, should be fetched from database
                        certNumber: `KKR-${user?.id || '001'}` // Default cert number, should be fetched from database
                      }}
                      commonDates={{
                        currentDate: format(new Date(), 'yyyy-MM-dd'),
                        startDate: progress.start_date || format(new Date(), 'yyyy-MM-dd'),
                        endDate: progress.end_date || format(new Date(), 'yyyy-MM-dd')
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : null;

      case 'notifications':
        return user?.role === 'Admin' ? (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
              <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center">
                <Bell className="w-6 h-6 mr-2 text-purple-600" />
                Notification Center
              </h3>

              <div className="grid md:grid-cols-3 gap-4 mb-6">
                <div className="bg-red-50 rounded-xl p-4 border border-red-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-red-800">Overdue Tasks</p>
                      <p className="text-2xl font-bold text-red-600">
                        {tasks.filter(t => isAfter(new Date(), new Date(t.deadline)) && t.status === 'pending').length}
                      </p>
                    </div>
                    <AlertCircle className="w-8 h-8 text-red-500" />
                  </div>
                </div>
                <div className="bg-yellow-50 rounded-xl p-4 border border-yellow-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-yellow-800">Pending Reviews</p>
                      <p className="text-2xl font-bold text-yellow-600">
                        {tasks.filter(t => t.status === 'submitted').length}
                      </p>
                    </div>
                    <Eye className="w-8 h-8 text-yellow-500" />
                  </div>
                </div>
                <div className="bg-green-50 rounded-xl p-4 border border-green-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-green-800">Active Interns</p>
                      <p className="text-2xl font-bold text-green-600">{interns.length}</p>
                    </div>
                    <Users className="w-8 h-8 text-green-500" />
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="font-semibold text-gray-800">Quick Actions</h4>
                <div className="grid md:grid-cols-2 gap-4">
                  {tasks.filter(t => isAfter(new Date(), new Date(t.deadline)) && t.status === 'pending').map(task => (
                    <div key={task.id} className="border border-red-200 rounded-xl p-4 bg-red-50">
                      <div className="flex items-center justify-between">
                        <div>
                          <h5 className="font-semibold text-red-800">{task.title}</h5>
                          <p className="text-sm text-red-600">Assigned to: {task.assigned_to_name || 'All Interns'}</p>
                          <p className="text-xs text-red-500">Overdue by {formatDistanceToNow(new Date(task.deadline))}</p>
                        </div>
                        <button
                          onClick={() => sendNotification(1, `URGENT: Task "${task.title}" is overdue. Please complete immediately.`)}
                          className="px-3 py-1 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm"
                        >
                          Send Reminder
                        </button>
                      </div>
                    </div>
                  ))}

                  {tasks.filter(t => t.status === 'submitted').map(task => (
                    <div key={task.id} className="border border-yellow-200 rounded-xl p-4 bg-yellow-50">
                      <div className="flex items-center justify-between">
                        <div>
                          <h5 className="font-semibold text-yellow-800">{task.title}</h5>
                          <p className="text-sm text-yellow-600">Submitted by: {task.assigned_to_name || 'Intern'}</p>
                          <p className="text-xs text-yellow-500">
                            Status: {task.submission_status === 'late' ? 'Late Submission' : 'On Time'}
                          </p>
                        </div>
<button
  className="px-3 py-1 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition-colors text-sm"
  onClick={() => {
    if (task.submitted_at && task.file_path) {
      // Open the download link in a new tab
      window.open(`/api/admin/download-submission/${task.submission_id}`, '_blank');
    } else {
      alert('No submission file available for download.');
    }
  }}
>
  View Submission
</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : null;

      default:
        return <div>Page not found</div>;
    }
  };

  if (isLoading && !user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        {renderLoadingSpinner()}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      {renderSidebar()}
      
      {/* Sidebar Overlay for mobile */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main Content */}
      <div className="flex-1 md:ml-64">
        {renderHeader()}
        
        <main className="p-6 bg-gray-100/50 min-h-screen">
          {isLoading ? renderLoadingSpinner() : renderContent()}
        </main>
      </div>

      {/* Status Messages */}
      {submitStatus && (
        <div className={`fixed bottom-4 right-4 p-4 rounded-xl shadow-lg z-50 ${
          submitStatus.includes('Failed') || submitStatus.includes('error') 
            ? 'bg-red-100 text-red-800 border border-red-200' 
            : 'bg-green-100 text-green-800 border border-green-200'
        }`}>
          {submitStatus}
        </div>
      )}
      
      {uploadStatus && (
        <div className={`fixed bottom-4 right-4 p-4 rounded-xl shadow-lg z-50 ${
          uploadStatus.includes('Failed') || uploadStatus.includes('error') 
            ? 'bg-red-100 text-red-800 border border-red-200' 
            : 'bg-green-100 text-green-800 border border-green-200'
        }`}>
          {uploadStatus}
        </div>
      )}
    </div>
  );
};

export default Dashboard;