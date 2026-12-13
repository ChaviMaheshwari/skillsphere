import React, { useState, useEffect, useRef } from 'react';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import { fetchContacts, fetchMessagesByContact, sendMessageApi } from '../services/api';
import { Message, ChatContact } from '../types';
import {
  Send,
  Search,
  Circle,
  ArrowLeft,
  MessageSquare,
  Inbox,
  Phone,
  Video,
  MoreVertical,
  Paperclip,
  Image as ImageIcon,
  Check,
  CheckCheck,
  FileText,
  X,
  Briefcase,
  Trash2,
  Lock
} from 'lucide-react';

interface ChatPageProps {
  onNavigate: (page: string, extraData?: any) => void;
  targetContact?: ChatContact | null;
}

export const ChatPage: React.FC<ChatPageProps> = ({ onNavigate, targetContact }) => {
  const { socket, startCall, registerUserSocket } = useSocket();
  const { user } = useAuth();
  const [contacts, setContacts] = useState<ChatContact[]>([]);
  const [activeContact, setActiveContact] = useState<ChatContact | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [selectedFile, setSelectedFile] = useState<{
    url: string;
    name: string;
    type: 'image' | 'file';
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Register socket on mount
  useEffect(() => {
    if (user?.id) {
      registerUserSocket(user.id, user.name);
    }
  }, [user]);

  // Scroll to bottom when messages update
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    async function loadContactsData() {
      setLoading(true);
      try {
        const fetchedContacts = await fetchContacts(user?.id, user?.role);
        let list: ChatContact[] = fetchedContacts || [];

        if (targetContact) {
          const existing = list.find(
            (c) => c.id === targetContact.id || c.name.toLowerCase() === targetContact.name.toLowerCase()
          );
          if (existing) {
            setActiveContact(existing);
            const msgs = await fetchMessagesByContact(existing.id, user?.id);
            setMessages(msgs || []);
          } else {
            const newContact: ChatContact = {
              id: targetContact.id || `c-${Date.now()}`,
              name: targetContact.name,
              avatar:
                targetContact.avatar ||
                'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=300&q=80',
              status: 'Online',
              lastMessage: targetContact.lastMessage || 'Conversation started',
              lastMessageTime: targetContact.lastMessageTime || 'Just now',
              unreadCount: 0,
              jobId: targetContact.jobId,
              jobTitle: targetContact.jobTitle,
              role: targetContact.role,
              clientId: targetContact.clientId,
              freelancerId: targetContact.freelancerId,
            };
            list = [newContact, ...list];
            setActiveContact(newContact);
            const msgs = await fetchMessagesByContact(newContact.id, user?.id);
            setMessages(msgs || []);
          }
        } else if (list.length > 0) {
          const first = list[0];
          setActiveContact(first);
          const msgs = await fetchMessagesByContact(first.id, user?.id);
          setMessages(msgs || []);
        } else {
          setActiveContact(null);
          setMessages([]);
        }
        setContacts(list);
      } catch (e) {
        console.error('Failed to load contacts:', e);
      }
      setLoading(false);
    }
    loadContactsData();
  }, [targetContact, user?.id, user?.role]);

  useEffect(() => {
    if (!socket) return;

    // Join room for real-time messaging
    if (activeContact && user?.id) {
      const roomName = `room-${[user.id, activeContact.id].sort().join('-')}`;
      socket.emit('join-room', roomName);
      socket.emit('join_room', roomName);
    }

    const handleReceiveMessage = (newMessage: Message) => {
      // Only add this message to the view if it belongs to the active conversation.
      // This prevents messages from other conversations leaking into the current chat.
      const isForThisConversation =
        activeContact &&
        user?.id &&
        (
          (newMessage.senderId === user.id && newMessage.recipientId === activeContact.id) ||
          (newMessage.senderId === activeContact.id && newMessage.recipientId === user.id)
        );

      if (!isForThisConversation) return;

      setMessages((prev) => {
        if (prev.some((m) => m.id === newMessage.id)) return prev;
        return [...prev, newMessage];
      });
    };

    socket.on('receive_message', handleReceiveMessage);

    return () => {
      socket.off('receive_message', handleReceiveMessage);
    };
  }, [socket, activeContact, user]);

  const handleSelectContact = async (c: ChatContact) => {
    setActiveContact(c);
    setShowMoreMenu(false);
    const msgs = await fetchMessagesByContact(c.id, user?.id);
    setMessages(msgs || []);
  };

  // Handle Attachment Selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const isImg = file.type.startsWith('image/');
      setSelectedFile({
        url: reader.result as string,
        name: file.name,
        type: isImg ? 'image' : 'file',
      });
    };
    reader.readAsDataURL(file);
  };

  // Initiate Voice Call
  const handleStartVoiceCall = () => {
    if (!activeContact || !user?.id) return;
    startCall({
      targetUserId: activeContact.id,
      targetUserName: activeContact.name,
      targetUserAvatar: activeContact.avatar,
      callType: 'voice',
      isIncoming: false,
      jobId: activeContact.jobId,
    });
  };

  // Initiate Video Call
  const handleStartVideoCall = () => {
    if (!activeContact || !user?.id) return;
    startCall({
      targetUserId: activeContact.id,
      targetUserName: activeContact.name,
      targetUserAvatar: activeContact.avatar,
      callType: 'video',
      isIncoming: false,
      jobId: activeContact.jobId,
    });
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!inputText.trim() && !selectedFile) || !activeContact) return;

    const textToSend = inputText.trim();
    const fileToSend = selectedFile;

    setInputText('');
    setSelectedFile(null);

    try {
      const sentMsg = await sendMessageApi({
        senderId: user?.id || 'u-user',
        senderName: user?.name || 'User',
        senderAvatar:
          user?.avatar ||
          'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=300&q=80',
        recipientId: activeContact.id,
        recipientName: activeContact.name,
        text: textToSend,
        jobId: activeContact.jobId,
        attachmentUrl: fileToSend?.url,
        attachmentName: fileToSend?.name,
        attachmentType: fileToSend?.type,
      });

      setMessages((prev) => [...prev, sentMsg]);

      if (socket) {
        socket.emit('send_message', sentMsg);
      }
    } catch (e) {
      console.error('Error sending message:', e);
    }
  };

  const filteredContacts = contacts.filter((c) =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#0c0a22] text-white p-4 sm:p-6 lg:p-8">
      <div className="max-w-6xl mx-auto space-y-4">
        {/* Back Navigation */}
        <button
          onClick={() =>
            onNavigate(user?.role === 'client' ? 'client-dashboard' : 'freelancer-dashboard')
          }
          className="flex items-center gap-2 text-xs text-purple-300 hover:text-white font-semibold transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </button>

        {/* CHAT CONTAINER */}
        <div className="bg-[#130f37] border border-purple-500/30 rounded-3xl overflow-hidden shadow-2xl h-[680px] flex flex-col md:flex-row relative">
          
          {/* Left Contacts Sidebar */}
          <div className="w-full md:w-80 border-b md:border-b-0 md:border-r border-purple-900/40 p-4 space-y-4 flex flex-col bg-[#0e0a2d]">
            <div className="flex items-center justify-between pb-2 border-b border-purple-900/40">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-purple-400" /> Real-Time Chat
              </h2>
              <span className="text-[10px] bg-purple-950 text-purple-300 px-2 py-0.5 rounded-full font-semibold border border-purple-800/40">
                WebRTC & Socket.IO
              </span>
            </div>

            {/* Contacts Search Bar */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-purple-400 absolute left-3 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search conversations..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-purple-950/60 border border-purple-800/40 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-purple-500/50"
              />
            </div>

            {/* Contacts List */}
            <div className="flex-1 overflow-y-auto space-y-1">
              {filteredContacts.length === 0 ? (
                <div className="py-12 text-center text-xs text-gray-400 space-y-2">
                  <Inbox className="w-8 h-8 text-purple-400 mx-auto opacity-70" />
                  <p>No conversations yet.</p>
                  <p className="text-[10px] text-gray-500 max-w-[180px] mx-auto">
                    Only clients and freelancers associated with the same job can chat or call.
                  </p>
                </div>
              ) : (
                filteredContacts.map((c) => {
                  const isSelected = activeContact?.id === c.id;
                  return (
                    <div
                      key={c.id}
                      onClick={() => handleSelectContact(c)}
                      className={`p-3 rounded-xl cursor-pointer flex items-center gap-3 transition-all ${
                        isSelected
                          ? 'bg-purple-600/80 text-white shadow-lg'
                          : 'hover:bg-purple-950/40 text-gray-300'
                      }`}
                    >
                      <div className="relative">
                        <img
                          src={c.avatar}
                          alt={c.name}
                          className="w-10 h-10 rounded-xl object-cover ring-1 ring-purple-500/30"
                        />
                        <span
                          className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-[#0e0a2d] ${
                            c.status === 'Online' ? 'bg-emerald-400' : 'bg-gray-500'
                          }`}
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-bold text-white truncate">{c.name}</h4>
                          <span className="text-[10px] text-gray-400">{c.lastMessageTime}</span>
                        </div>
                        <p className="text-[11px] text-gray-300 truncate mt-0.5">
                          {c.lastMessage}
                        </p>
                        {c.jobTitle && (
                          <div className="flex items-center gap-1 text-[9px] text-purple-300/70 mt-1 truncate">
                            <Briefcase className="w-2.5 h-2.5" />
                            <span className="truncate">{c.jobTitle}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Active Conversation Area */}
          <div className="flex-1 flex flex-col bg-[#130f37] relative">
            {activeContact ? (
              <>
                {/* Active Header */}
                <div className="p-4 border-b border-purple-900/40 flex items-center justify-between bg-[#120e38]">
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <img
                        src={activeContact.avatar}
                        alt={activeContact.name}
                        className="w-10 h-10 rounded-xl object-cover ring-2 ring-purple-500/40"
                      />
                      <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-[#120e38] bg-emerald-400" />
                    </div>
                    <div>
                      <h3 className="text-xs sm:text-sm font-bold text-white flex items-center gap-2">
                        {activeContact.name}
                        <span className="text-[10px] text-emerald-400 font-normal flex items-center gap-1">
                          <Circle className="w-1.5 h-1.5 fill-emerald-400" /> Online
                        </span>
                      </h3>
                      {activeContact.jobTitle ? (
                        <p className="text-[10px] text-purple-300/80 flex items-center gap-1">
                          <Briefcase className="w-3 h-3 text-purple-400" /> {activeContact.jobTitle}
                        </p>
                      ) : (
                        <p className="text-[10px] text-purple-300/70">Verified SkillSphere Member</p>
                      )}
                    </div>
                  </div>

                  {/* Header Actions: Voice Call, Video Call, More Options */}
                  <div className="flex items-center gap-2">
                    {/* Voice Call Button */}
                    <button
                      onClick={handleStartVoiceCall}
                      className="p-2.5 rounded-xl bg-purple-900/50 hover:bg-purple-800 text-purple-200 hover:text-white border border-purple-700/40 transition-all shadow-md"
                      title="Start Voice Call"
                    >
                      <Phone className="w-4 h-4 text-emerald-400" />
                    </button>

                    {/* Video Call Button */}
                    <button
                      onClick={handleStartVideoCall}
                      className="p-2.5 rounded-xl bg-purple-900/50 hover:bg-purple-800 text-purple-200 hover:text-white border border-purple-700/40 transition-all shadow-md"
                      title="Start Video Call"
                    >
                      <Video className="w-4 h-4 text-purple-400" />
                    </button>

                    {/* More Options */}
                    <div className="relative">
                      <button
                        onClick={() => setShowMoreMenu(!showMoreMenu)}
                        className="p-2.5 rounded-xl bg-purple-900/50 hover:bg-purple-800 text-purple-200 hover:text-white border border-purple-700/40 transition-all"
                        title="More Options"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>

                      {showMoreMenu && (
                        <div className="absolute right-0 mt-2 w-48 bg-[#0e0a2d] border border-purple-500/30 rounded-2xl shadow-2xl p-2 z-30 space-y-1">
                          <button
                            onClick={() => {
                              setShowMoreMenu(false);
                              if (activeContact.jobId) {
                                onNavigate(
                                  user?.role === 'client' ? 'client-dashboard' : 'freelancer-dashboard'
                                );
                              }
                            }}
                            className="w-full text-left px-3 py-2 rounded-xl text-xs text-purple-200 hover:bg-purple-800/50 flex items-center gap-2"
                          >
                            <Briefcase className="w-3.5 h-3.5 text-purple-400" /> View Job Details
                          </button>
                          <button
                            onClick={() => {
                              setShowMoreMenu(false);
                              setMessages([]);
                            }}
                            className="w-full text-left px-3 py-2 rounded-xl text-xs text-red-300 hover:bg-red-950/50 flex items-center gap-2"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-red-400" /> Clear Chat History
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Messages Body */}
                <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-[#130f37]">
                  {messages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-xs text-gray-400 space-y-2">
                      <Lock className="w-8 h-8 text-purple-400/60" />
                      <p>End-to-end authorized conversation.</p>
                      <p className="text-[10px] text-gray-500">
                        Send a message or attach files to begin collaboration.
                      </p>
                    </div>
                  ) : (
                    messages.map((m) => {
                      const isMe = m.senderId === user?.id;
                      return (
                        <div
                          key={m.id}
                          className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                        >
                          <div
                            className={`max-w-xs sm:max-w-md p-3.5 rounded-2xl text-xs leading-relaxed space-y-2 ${
                              isMe
                                ? 'bg-purple-600 text-white rounded-br-none shadow-lg'
                                : 'bg-purple-950/80 border border-purple-800/40 text-gray-200 rounded-bl-none'
                            }`}
                          >
                            {/* Attachment Rendering */}
                            {m.attachmentUrl && (
                              <div className="rounded-xl overflow-hidden bg-black/30 border border-purple-500/20 p-1">
                                {m.attachmentType === 'image' ? (
                                  <img
                                    src={m.attachmentUrl}
                                    alt="attachment"
                                    className="max-h-48 w-full object-cover rounded-lg"
                                  />
                                ) : (
                                  <a
                                    href={m.attachmentUrl}
                                    download={m.attachmentName || 'attachment'}
                                    className="flex items-center gap-2 p-2 text-xs text-purple-200 hover:underline"
                                  >
                                    <FileText className="w-4 h-4 text-purple-300" />
                                    <span className="truncate max-w-[180px]">
                                      {m.attachmentName || 'Download File'}
                                    </span>
                                  </a>
                                )}
                              </div>
                            )}

                            {/* Text Message */}
                            {m.text && <p>{m.text}</p>}
                          </div>

                          {/* Time & Read Status */}
                          <div className="flex items-center gap-1 text-[10px] text-gray-400 mt-1 px-1">
                            <span>{m.timestamp}</span>
                            {isMe && (
                              <span title={m.isRead ? 'Read' : 'Delivered'}>
                                {m.isRead ? (
                                  <CheckCheck className="w-3 h-3 text-emerald-400" />
                                ) : (
                                  <Check className="w-3 h-3 text-gray-400" />
                                )}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Selected File Attachment Badge */}
                {selectedFile && (
                  <div className="px-4 py-2 bg-[#0e0a2d] border-t border-purple-900/40 flex items-center justify-between text-xs text-purple-300">
                    <div className="flex items-center gap-2 truncate">
                      {selectedFile.type === 'image' ? (
                        <ImageIcon className="w-4 h-4 text-purple-400" />
                      ) : (
                        <FileText className="w-4 h-4 text-purple-400" />
                      )}
                      <span className="truncate max-w-[200px]">{selectedFile.name}</span>
                    </div>
                    <button
                      onClick={() => setSelectedFile(null)}
                      className="p-1 hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {/* Hidden File Input */}
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  className="hidden"
                />

                {/* Message Input Form */}
                <form
                  onSubmit={handleSend}
                  className="p-4 border-t border-purple-900/40 flex items-center gap-2 bg-[#0e0a2d]"
                >
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="p-2.5 rounded-xl bg-purple-950/60 hover:bg-purple-900 text-purple-300 hover:text-white border border-purple-800/40 transition-all"
                    title="Attach Image or File"
                  >
                    <Paperclip className="w-4 h-4" />
                  </button>

                  <input
                    type="text"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    placeholder="Type your message..."
                    className="flex-1 px-4 py-2.5 rounded-xl bg-purple-950/60 border border-purple-800/40 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
                  />

                  <button
                    type="submit"
                    className="p-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white shadow-lg transition-all"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </>
            ) : (
              <div className="h-full flex flex-col items-center justify-center p-8 text-center space-y-3">
                <MessageSquare className="w-12 h-12 text-purple-400 opacity-60" />
                <h3 className="text-base font-bold text-white">Select a Conversation</h3>
                <p className="text-xs text-gray-400 max-w-xs">
                  Choose a client or freelancer from the sidebar to start chatting, voice calling, or video calling.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

