import React, { useContext } from "react";
import { BrowserRouter as Router, Route, Routes, Navigate } from "react-router-dom";
import { AuthContext, AuthProvider } from "./context/AuthContext";
import Login from "./pages/Login";
import Home from "./pages/Home";
import Profile from "./pages/Profile";
import Register from "./pages/Register";
import FormBuilder from "./pages/FormBuilder";
import FormPosts from "./pages/FormPosts";
import ManagePosts from './pages/ManagePosts'
import ViewForms from "./pages/ViewForms";
import MainLayout from "./layouts/MainLayout";
import UserList from "./pages/UserList";
import UserDetail from "./pages/UserDetail";
import ChartDashboard from "./pages/ChartDashboard";
import Professionals from "./pages/Professionals";
import AppSettings from "./pages/AppSettings";

const PrivateRoute = ({ children }: { children: any }) => {
  const { user, isLoading } = useContext(AuthContext);

  if (isLoading) {
    return <div>Carregando...</div>;
  }

  return user ? children : <Navigate to="/login" replace />;
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/"
            element={
              <PrivateRoute>
                <MainLayout>
                  <Home />
                </MainLayout>
              </PrivateRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <PrivateRoute>
                <MainLayout>
                  <Profile />
                </MainLayout>
              </PrivateRoute>
            }
          />
          <Route
            path="/register"
            element={
              <PrivateRoute>
                <MainLayout>
                  <Register />
                </MainLayout>
              </PrivateRoute>
            }
          />
          <Route
            path="/form-builder"
            element={
              <PrivateRoute>
                <MainLayout>
                  <FormBuilder />
                </MainLayout>
              </PrivateRoute>
            }
          />
          <Route
            path="/form-builder/:id"
            element={
              <PrivateRoute>
                <MainLayout>
                  <FormBuilder />
                </MainLayout>
              </PrivateRoute>
            }
          />
           <Route
            path="/form-posts"
            element={
              <PrivateRoute>
                <MainLayout>
                  <FormPosts />
                </MainLayout>
              </PrivateRoute>
            }
          />
          <Route
            path="/manage-posts"
            element={
              <PrivateRoute>
                <MainLayout>
                  <ManagePosts />
                </MainLayout>
              </PrivateRoute>
            }
          />
          <Route
            path="/view-forms"
            element={
              <PrivateRoute>
                <MainLayout>
                  <ViewForms />
                </MainLayout>
              </PrivateRoute>
            }
          />
          <Route
            path="/charts"
            element={
              <PrivateRoute>
                <MainLayout>
                  <ChartDashboard />
                </MainLayout>
              </PrivateRoute>
            }
          />
          <Route
            path="/users"
            element={
              <PrivateRoute>
                <MainLayout>
                  <UserList />
                </MainLayout>
              </PrivateRoute>
            }
          />
          <Route
            path="/user/:id"
            element={
              <PrivateRoute>
                <MainLayout>
                  <UserDetail />
                </MainLayout>
              </PrivateRoute>
            }
          />
          <Route
            path="/professionals"
            element={
              <PrivateRoute>
                <MainLayout>
                  <Professionals />
                </MainLayout>
              </PrivateRoute>
            }
          />
          <Route
            path="/app-settings"
            element={
              <PrivateRoute>
                <MainLayout>
                  <AppSettings />
                </MainLayout>
              </PrivateRoute>
            }
          />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
