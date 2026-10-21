import React from 'react';
import { AuthCard } from '../../components/auth/AuthCard';

export const LoginPage: React.FC = () => {
  return <AuthCard initialMode="signin" />;
};

export default LoginPage;
