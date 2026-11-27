import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './contexts/ThemeContext';
import { ChatProvider } from './contexts/ChatContext';
import { ChatPage } from './pages/ChatPage';

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <ChatProvider>
          <Routes>
            <Route path="/" element={<ChatPage />} />
            <Route path="/c/:sessionId" element={<ChatPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </ChatProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
};

export default App;
