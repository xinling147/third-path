'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function RegisterPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/users/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || '注册失败');
      }

      const data = await res.json();
      // Auto login after register
      const loginRes = await fetch('/api/users/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      if (loginRes.ok) {
        const loginData = await loginRes.json();
        localStorage.setItem('token', loginData.token);
        router.push('/game');
      } else {
        router.push('/game');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '注册出错');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="register-container">
      <form onSubmit={handleSubmit} className="register-form">
        <h1>选项之外</h1>
        <p className="subtitle">创建账号</p>

        {error && <div className="error-message">{error}</div>}

        <div className="form-group">
          <label htmlFor="username">用户名</label>
          <input
            id="username"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            autoComplete="username"
          />
        </div>

        <div className="form-group">
          <label htmlFor="password">密码</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="new-password"
          />
        </div>

        <button type="submit" disabled={isLoading}>
          {isLoading ? '注册中...' : '注册'}
        </button>

        <p className="login-link">
          已有账号？<a href="/game">前往登录</a>
        </p>
      </form>

      <style jsx>{`
        .register-container {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
        }

        .register-form {
          background: rgba(255, 255, 255, 0.05);
          backdrop-filter: blur(10px);
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 16px;
          padding: 48px;
          width: 100%;
          max-width: 400px;
        }

        h1 {
          color: #e8e8e8;
          font-size: 2rem;
          margin: 0 0 8px 0;
          text-align: center;
        }

        .subtitle {
          color: #888;
          text-align: center;
          margin: 0 0 32px 0;
        }

        .error-message {
          background: rgba(255, 82, 82, 0.1);
          border: 1px solid rgba(255, 82, 82, 0.3);
          border-radius: 8px;
          color: #ff5252;
          padding: 12px 16px;
          margin-bottom: 24px;
          font-size: 0.9rem;
        }

        .form-group {
          margin-bottom: 20px;
        }

        label {
          display: block;
          color: #aaa;
          font-size: 0.85rem;
          margin-bottom: 8px;
        }

        input {
          width: 100%;
          padding: 12px 16px;
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 8px;
          color: #e8e8e8;
          font-size: 1rem;
          box-sizing: border-box;
          transition: border-color 0.2s;
        }

        input:focus {
          outline: none;
          border-color: rgba(100, 200, 255, 0.5);
        }

        input::placeholder {
          color: #666;
        }

        button {
          width: 100%;
          padding: 14px;
          background: linear-gradient(135deg, #4a90d9 0%, #357abd 100%);
          border: none;
          border-radius: 8px;
          color: white;
          font-size: 1rem;
          font-weight: 600;
          cursor: pointer;
          transition: opacity 0.2s, transform 0.1s;
        }

        button:hover:not(:disabled) {
          opacity: 0.9;
        }

        button:active:not(:disabled) {
          transform: scale(0.98);
        }

        button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .login-link {
          text-align: center;
          color: #888;
          margin-top: 24px;
          font-size: 0.9rem;
        }

        .login-link a {
          color: #4a90d9;
          text-decoration: none;
        }

        .login-link a:hover {
          text-decoration: underline;
        }
      `}</style>
    </div>
  );
}
