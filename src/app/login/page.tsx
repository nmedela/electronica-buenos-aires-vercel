'use client';

import { useRouter } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import {
  MuiButton,
  MuiLinearProgress,
  MuiTextField,
} from '@/components/ui/MuiPrimitives';
import { apiClient, ApiClientError } from '@/lib/api-client';

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;
    apiClient.auth
      .verify()
      .then((res) => {
        if (!active) {
          return;
        }
        if (res.code === 0) {
          router.replace('/wo/new/-1');
          return;
        }
        setIsLoading(false);
      })
      .catch(() => {
        if (active) {
          setIsLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setMessage('No deje campos vacíos');
      return;
    }

    setMessage('');
    setIsLoading(true);
    try {
      const res = await apiClient.auth.login(username.trim(), password);
      if (res.code === 0) {
        router.push('/wo/new/-1');
        return;
      }
      setMessage(res.message || 'Credenciales inválidas');
    } catch (err) {
      setMessage(
        err instanceof ApiClientError ? err.message : 'Error al iniciar sesión',
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md pt-4">
      <div className="mui-paper p-6">
        <form onSubmit={handleSubmit} className="flex flex-col items-center gap-5">
          <div className="h-[200px] w-[200px] overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/assets/logoEmpresa.png"
              alt="Electrónica Buenos Aires"
              className="h-full w-full object-contain"
            />
          </div>

          <div className="w-full max-w-xs">
            <MuiTextField
              id="username"
              name="username"
              label="Nombre de usuario"
              value={username}
              disabled={isLoading}
              onChange={(val) => {
                setUsername(val);
                setMessage('');
              }}
            />
          </div>

          <div className="w-full max-w-xs">
            <MuiTextField
              id="password"
              name="password"
              label="Password"
              type="password"
              value={password}
              disabled={isLoading}
              onChange={(val) => {
                setPassword(val);
                setMessage('');
              }}
            />
          </div>

          <MuiButton type="submit" color="primary" disabled={isLoading}>
            Login
          </MuiButton>

          {!isLoading && message && (
            <p className="text-center text-sm text-red-600">{message}</p>
          )}

          {isLoading && (
            <div className="w-full">
              <MuiLinearProgress />
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
