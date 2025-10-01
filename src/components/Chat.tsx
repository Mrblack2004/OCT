import React, { useState, useEffect, useRef } from 'react';

interface ChatMessage {
  id: number;
  sender_id: number;
  receiver_id: number | null;
  target_role: 'Intern' | 'Admin' | null;
  message: string;
  sent_at: string;
  sender_name: string;
  sender_role: 'Intern' | 'Admin';
}

interface ChatProps {
  userRole: 'Intern' | 'Admin';
}

const Chat: React.FC<ChatProps> = ({ userRole }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const fetchMessages = async () => {
    try {
      const res = await fetch('/api/chat/messages', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setMessages(data);
      }
    } catch (error) {
      console.error('Failed to fetch chat messages:', error);
    }
  };

  useEffect(() => {
    fetchMessages();
    const interval = setInterval(fetchMessages, 5000); // Poll every 5 seconds
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async () => {
    if (!newMessage.trim()) return;

    try {
      const res = await fetch('/api/chat/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ message: newMessage, target_role: userRole === 'Admin' ? 'Intern' : 'Admin' }),
      });
      if (res.ok) {
        setNewMessage('');
        fetchMessages();
      } else {
        console.error('Failed to send message');
      }
    } catch (error) {
      console.error('Send message error:', error);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="flex flex-col h-full max-h-[600px] bg-white rounded-xl shadow-lg p-4 border border-gray-200">
      <div className="flex-1 overflow-y-auto mb-4 space-y-3">
        {messages.length === 0 && <p className="text-center text-gray-500">No messages yet.</p>}
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`max-w-xs p-2 rounded-lg ${
              msg.sender_role === userRole ? 'bg-purple-100 self-end' : 'bg-gray-200 self-start'
            }`}
          >
            <div className="text-xs font-semibold text-gray-700">{msg.sender_name} ({msg.sender_role})</div>
            <div className="whitespace-pre-wrap">{msg.message}</div>
            <div className="text-xs text-gray-500 text-right">{new Date(msg.sent_at).toLocaleTimeString()}</div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>
      <div className="flex space-x-2">
        <textarea
          className="flex-1 border border-gray-300 rounded-lg p-2 resize-none focus:outline-none focus:ring-2 focus:ring-purple-500"
          rows={2}
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type your message..."
        />
        <button
          onClick={handleSendMessage}
          className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors"
        >
          Send
        </button>
      </div>
    </div>
  );
};

export default Chat;
