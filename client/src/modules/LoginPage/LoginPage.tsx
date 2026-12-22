import { Link, useNavigate } from 'react-router';
import styles from './LoginPage.module.scss';
import { useState } from 'react';
import type { ApiError } from '../../types/ApiError';
import { loginUser } from '../../api/api';
import { useAuth } from '../../shared/contexts/AuthContext';

export const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<null | ApiError>(null);

  const navigate = useNavigate();
  const { setAuthData } = useAuth();

  const handleEmailChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setEmail(event.target.value);
  };

  const handlePasswordChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setPassword(event.target.value);
  };

  const handleFormSubmit = async (
    event: React.SubmitEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    setError(null);

    const userLogin = {
      email,
      password,
    };

    const response = await loginUser(userLogin);

    if (response.error) {
      setError(response.error);

      return;
    }

    setAuthData(response.data);

    navigate('/profile');
  };

  return (
    <div className={styles.loginPage}>
      <div className={styles.container}>
        <div className={styles.header}>
          <h1 className={styles.headerText}>Sign in to Node Auth App</h1>
        </div>

        <form className={styles.form} onSubmit={handleFormSubmit}>
          <div className={styles.inputs}>
            <div className={styles.inputContainer}>
              <label htmlFor="email" className={styles.labelText}>
                Email address
              </label>
              <input
                type="email"
                name="email"
                id="email"
                placeholder="Enter your email"
                value={email}
                onChange={handleEmailChange}
                required
                className={styles.input}
              />
            </div>

            <div className={styles.inputContainer}>
              <label htmlFor="password" className={styles.labelText}>
                Password
              </label>
              <input
                type="password"
                name="password"
                id="password"
                placeholder="Enter your password"
                value={password}
                onChange={handlePasswordChange}
                required
                className={styles.input}
              />
            </div>
          </div>

          <Link to="/forgot-password" className={styles.linkText}>
            Forgot your password?
          </Link>

          {error && (
            <ul className={styles.errors}>
              <li>
                <p className={styles.errorMessage}>{error.message}</p>
              </li>
            </ul>
          )}

          <button type="submit" className={styles.formButton}>
            Sign in
          </button>

          <p className={styles.switchText}>
            Don't have an account?{' '}
            <Link to={'/registration'} className={styles.linkText}>
              Register now
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
};
