import React, { createContext, useContext, useEffect, useState, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { CallData, CallOverlay } from '../components/CallOverlay';

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  time: string;
  type: 'hire' | 'job' | 'proposal' | 'chat';
}

interface SocketContextType {
  socket: Socket | null;
  isConnected: boolean;
  activeNotificationsCount: number;
  notifications: AppNotification[];
  toastNotification: AppNotification | null;
  activeCallData: CallData | null;
  registerUserSocket: (userId: string) => void;
  startCall: (data: CallData) => void;
  closeCall: () => void;
  clearNotifications: () => void;
  clearToast: () => void;
  addNotification: (notif: Omit<AppNotification, 'id' | 'time'>) => void;
  sendHireNotification: (data: { clientName: string; freelancerName: string; jobTitle: string; amount: number }) => void;
}

const SocketContext = createContext<SocketContextType>({
  socket: null,
  isConnected: false,
  activeNotificationsCount: 0,
  notifications: [],
  toastNotification: null,
  activeCallData: null,
  registerUserSocket: () => {},
  startCall: () => {},
  closeCall: () => {},
  clearNotifications: () => {},
  clearToast: () => {},
  addNotification: () => {},
  sendHireNotification: () => {},
});

export const SocketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [activeNotificationsCount, setActiveNotificationsCount] = useState(2);
  const [activeCallData, setActiveCallData] = useState<CallData | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string>('');
  const [currentUserName, setCurrentUserName] = useState<string>('');

  const [notifications, setNotifications] = useState<AppNotification[]>([
    {
      id: 'n-1',
      title: 'Welcome to SkillSphere',
      message: 'Explore local opportunities and submit proposals.',
      time: '10m ago',
      type: 'job',
    },
    {
      id: 'n-2',
      title: 'Profile Verified',
      message: 'Your account has been granted verified specialist status.',
      time: '1h ago',
      type: 'job',
    },
  ]);
  const [toastNotification, setToastNotification] = useState<AppNotification | null>(null);

  const registerUserSocket = (userId: string, userName?: string) => {
    if (userId) {
      setCurrentUserId(userId);
      if (userName) setCurrentUserName(userName);
      if (socket) {
        socket.emit('register_user', userId);
      }
    }
  };

  // Re-register whenever the socket reconnects or currentUserId changes (e.g. after login)
  useEffect(() => {
    if (socket && currentUserId) {
      socket.emit('register_user', currentUserId);
    }
  }, [socket, currentUserId]);

  const startCall = (data: CallData) => {
    setActiveCallData(data);
  };

  const closeCall = () => {
    setActiveCallData(null);
  };

  const addNotification = (notif: Omit<AppNotification, 'id' | 'time'>) => {
    const newNotif: AppNotification = {
      ...notif,
      id: `n-${Date.now()}`,
      time: 'Just now',
    };
    setNotifications((prev) => [newNotif, ...prev]);
    setActiveNotificationsCount((prev) => prev + 1);
    setToastNotification(newNotif);
    setTimeout(() => {
      setToastNotification((current) => (current?.id === newNotif.id ? null : current));
    }, 6000);
  };

  const clearToast = () => {
    setToastNotification(null);
  };

  const sendHireNotification = (data: { clientName: string; freelancerName: string; jobTitle: string; amount: number }) => {
    const notifClient: Omit<AppNotification, 'id' | 'time'> = {
      title: 'Freelancer Hired Successfully!',
      message: `You hired ${data.freelancerName} for "${data.jobTitle}" (₹${data.amount.toLocaleString('en-IN')}). Job status is now Active.`,
      type: 'hire',
    };

    const notifFreelancer: Omit<AppNotification, 'id' | 'time'> = {
      title: 'You Have Been Hired!',
      message: `${data.clientName} hired you for "${data.jobTitle}" (₹${data.amount.toLocaleString('en-IN')}). Job status is now Active.`,
      type: 'hire',
    };

    addNotification(notifClient);

    if (socket) {
      socket.emit('hire_notification', {
        clientName: data.clientName,
        freelancerName: data.freelancerName,
        jobTitle: data.jobTitle,
        amount: data.amount,
        notifFreelancer,
      });
    }
  };

  useEffect(() => {
    const socketUrl =
      import.meta.env.VITE_SOCKET_URL ||
      (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
        ? 'http://localhost:5000'
        : window.location.origin);

    const socketInstance = io(socketUrl, {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
    });

    socketInstance.on('connect', () => {
      setIsConnected(true);
      // Re-register the authenticated user with this new socket connection.
      // We read currentUserId from state via a ref to avoid stale closures.
    });

    socketInstance.on('disconnect', () => {
      setIsConnected(false);
    });

    socketInstance.on('new_chat_activity', () => {
      setActiveNotificationsCount((prev) => prev + 1);
    });

    socketInstance.on('receive_hire_notification', (data: any) => {
      if (data && data.notifFreelancer) {
        addNotification(data.notifFreelancer);
      }
    });

    // Handle Incoming Call Socket Signal globally
    const handleIncomingCall = (data: any) => {
      console.log('Global incoming call event received:', data);
      setActiveCallData({
        targetUserId: data.from,
        targetUserName: data.callerName || 'Incoming Caller',
        targetUserAvatar: data.callerAvatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=300&q=80',
        callType: data.callType || 'video',
        isIncoming: true,
        jobId: data.jobId,
        signal: data.signal,
      });
    };

    socketInstance.on('incoming_call', handleIncomingCall);
    socketInstance.on('incoming-call', handleIncomingCall);

    setSocket(socketInstance);

    return () => {
      socketInstance.disconnect();
    };
  }, []);

  const clearNotifications = () => {
    setActiveNotificationsCount(0);
  };

  return (
    <SocketContext.Provider
      value={{
        socket,
        isConnected,
        activeNotificationsCount,
        notifications,
        toastNotification,
        activeCallData,
        registerUserSocket,
        startCall,
        closeCall,
        clearNotifications,
        clearToast,
        addNotification,
        sendHireNotification,
      }}
    >
      {children}
      {/* Global Call Overlay for Voice & Video Calls */}
      {activeCallData && (
        <CallOverlay
          socket={socket}
          currentUserId={currentUserId}
          currentUserName={currentUserName}
          callData={activeCallData}
          onCloseCall={closeCall}
        />
      )}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
