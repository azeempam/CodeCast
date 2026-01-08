import './App.css';
import { Routes, Route, Navigate } from "react-router-dom";
import Home from './components/Home';
import EditorPage from './components/EditorPage';
import Login from './components/Login';
import Register from './components/Register';
import { Toaster } from 'react-hot-toast';

function ProtectedRoute({ children }) {
  const token = localStorage.getItem("token");
  return token ? children : <Navigate to="/login" />;
}

function App() {
  return (
    <>
    <div>
      <Toaster  position='top-center'></Toaster>
    </div>
    <Routes>
     <Route path='/login' element={ <Login /> } />
     <Route path='/register' element={ <Register /> } />
     <Route path='/' element={ <ProtectedRoute><Home /></ProtectedRoute> } />
     <Route path='/editor/:roomId' element={ <ProtectedRoute><EditorPage /></ProtectedRoute> } />
    </Routes>
    </>
  );
}

export default App;
