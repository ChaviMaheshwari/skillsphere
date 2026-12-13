import { Server, Socket } from 'socket.io';

// Map of userId -> socketId and socketId -> userId
const userSocketMap = new Map<string, string>();
const socketUserMap = new Map<string, string>();

export const setupChatSocket = (io: Server) => {
  io.on('connection', (socket: Socket) => {
    console.log('Socket client connected:', socket.id);

    // Register user ID with socket
    socket.on('register_user', (userId: string) => {
      if (userId) {
        userSocketMap.set(userId, socket.id);
        socketUserMap.set(socket.id, userId);
        console.log(`User ${userId} registered with socket ${socket.id}`);
        io.emit('user_status_changed', { userId, status: 'Online' });
      }
    });

    // Room join support (both dash and underscore) with participant isolation
    const handleJoinRoom = (room: string) => {
      if (!room) return;
      const registeredUserId = socketUserMap.get(socket.id);
      if (room.startsWith('room-') && registeredUserId) {
        const roomParts = room.slice(5);
        if (!roomParts.includes(registeredUserId)) {
          console.warn(`Socket ${socket.id} (${registeredUserId}) blocked from joining unauthorized room ${room}`);
          return;
        }
      }
      socket.join(room);
      console.log(`Socket ${socket.id} joined room ${room}`);
    };
    socket.on('join_room', handleJoinRoom);
    socket.on('join-room', handleJoinRoom);

    // Messaging — messages are delivered only to the recipient's socket and
    // to the shared conversation room. No global broadcast.
    socket.on('send_message', (data: any) => {
      const registeredSenderId = socketUserMap.get(socket.id);
      const effectiveSenderId = registeredSenderId || data?.senderId;

      if (!data || !data.recipientId || !effectiveSenderId) {
        return;
      }

      // Prevent spoofing another user's senderId over socket
      const payload = registeredSenderId ? { ...data, senderId: registeredSenderId } : data;

      // Deliver to recipient's socket directly
      const targetSocketId = userSocketMap.get(payload.recipientId);
      if (targetSocketId) {
        io.to(targetSocketId).emit('receive_message', payload);
        io.to(targetSocketId).emit('new_chat_activity', payload);
      }

      // Also deliver to the shared conversation room (sorted so both sides join same name)
      const roomName = `room-${[effectiveSenderId, payload.recipientId].sort().join('-')}`;
      socket.to(roomName).emit('receive_message', payload);
    });

    // Notifications
    socket.on('hire_notification', (data: any) => {
      io.emit('receive_hire_notification', data);
    });

    // WEBRTC SIGNALING FOR VOICE & VIDEO CALLS

    // 1. Initiate Call (call-user / call_user)
    const handleCallUser = (data: {
      userToCall: string;
      signalData?: any;
      from: string;
      callerName: string;
      callerAvatar?: string;
      callType: 'voice' | 'video';
      jobId?: string;
      room?: string;
    }) => {
      console.log(`Call initiated from ${data.from} to ${data.userToCall} (${data.callType})`);
      const targetSocketId = userSocketMap.get(data.userToCall);
      const payload = {
        signal: data.signalData,
        from: data.from,
        callerName: data.callerName,
        callerAvatar: data.callerAvatar,
        callType: data.callType,
        jobId: data.jobId,
        room: data.room,
      };

      if (targetSocketId) {
        io.to(targetSocketId).emit('incoming_call', payload);
        io.to(targetSocketId).emit('incoming-call', payload);
      } else {
        // Fallback broadcast to room if target socket not directly registered
        if (data.room) {
          socket.to(data.room).emit('incoming_call', payload);
          socket.to(data.room).emit('incoming-call', payload);
        }
      }
    };
    socket.on('call_user', handleCallUser);
    socket.on('call-user', handleCallUser);

    // 2. Accept Call (accept-call / accept_call)
    const handleAcceptCall = (data: { to: string; signal?: any; answer?: any }) => {
      console.log(`Call accepted by socket ${socket.id}, sending to ${data.to}`);
      const targetSocketId = userSocketMap.get(data.to);
      const payload = { signal: data.signal || data.answer, from: socketUserMap.get(socket.id) };
      if (targetSocketId) {
        io.to(targetSocketId).emit('call_accepted', payload);
        io.to(targetSocketId).emit('accept-call', payload);
      } else {
        socket.broadcast.emit('call_accepted', payload);
        socket.broadcast.emit('accept-call', payload);
      }
    };
    socket.on('accept_call', handleAcceptCall);
    socket.on('accept-call', handleAcceptCall);

    // 3. Reject Call (reject-call / reject_call)
    const handleRejectCall = (data: { to: string; reason?: string }) => {
      console.log(`Call rejected for ${data.to}`);
      const targetSocketId = userSocketMap.get(data.to);
      const payload = { reason: data.reason || 'declined', from: socketUserMap.get(socket.id) };
      if (targetSocketId) {
        io.to(targetSocketId).emit('call_rejected', payload);
        io.to(targetSocketId).emit('reject-call', payload);
      } else {
        socket.broadcast.emit('call_rejected', payload);
        socket.broadcast.emit('reject-call', payload);
      }
    };
    socket.on('reject_call', handleRejectCall);
    socket.on('reject-call', handleRejectCall);

    // 4. Offer
    socket.on('offer', (data: { to: string; offer: any }) => {
      const targetSocketId = userSocketMap.get(data.to);
      const payload = { offer: data.offer, from: socketUserMap.get(socket.id) };
      if (targetSocketId) {
        io.to(targetSocketId).emit('offer', payload);
      } else {
        socket.broadcast.emit('offer', payload);
      }
    });

    // 5. Answer
    socket.on('answer', (data: { to: string; answer: any }) => {
      const targetSocketId = userSocketMap.get(data.to);
      const payload = { answer: data.answer, from: socketUserMap.get(socket.id) };
      if (targetSocketId) {
        io.to(targetSocketId).emit('answer', payload);
      } else {
        socket.broadcast.emit('answer', payload);
      }
    });

    // 6. ICE Candidate
    const handleIceCandidate = (data: { to: string; candidate: any }) => {
      const targetSocketId = userSocketMap.get(data.to);
      const payload = { candidate: data.candidate, from: socketUserMap.get(socket.id) };
      if (targetSocketId) {
        io.to(targetSocketId).emit('ice_candidate', payload);
        io.to(targetSocketId).emit('ice-candidate', payload);
      } else {
        socket.broadcast.emit('ice_candidate', payload);
        socket.broadcast.emit('ice-candidate', payload);
      }
    };
    socket.on('ice_candidate', handleIceCandidate);
    socket.on('ice-candidate', handleIceCandidate);

    // 7. End Call (end-call / end_call)
    const handleEndCall = (data: { to: string }) => {
      console.log(`End call event triggered from ${socket.id} to ${data?.to}`);
      if (data?.to) {
        const targetSocketId = userSocketMap.get(data.to);
        const payload = { from: socketUserMap.get(socket.id) };
        if (targetSocketId) {
          io.to(targetSocketId).emit('call_ended', payload);
          io.to(targetSocketId).emit('end-call', payload);
        } else {
          socket.broadcast.emit('call_ended', payload);
          socket.broadcast.emit('end-call', payload);
        }
      } else {
        socket.broadcast.emit('call_ended', { from: socketUserMap.get(socket.id) });
        socket.broadcast.emit('end-call', { from: socketUserMap.get(socket.id) });
      }
    };
    socket.on('end_call', handleEndCall);
    socket.on('end-call', handleEndCall);

    // Handle Disconnect
    socket.on('disconnect', () => {
      const userId = socketUserMap.get(socket.id);
      if (userId) {
        userSocketMap.delete(userId);
        socketUserMap.delete(socket.id);
        io.emit('user_status_changed', { userId, status: 'Offline' });
        io.emit('call_ended', { from: userId, reason: 'disconnected' });
        io.emit('end-call', { from: userId, reason: 'disconnected' });
      }
      console.log('Socket client disconnected:', socket.id);
    });
  });
};
