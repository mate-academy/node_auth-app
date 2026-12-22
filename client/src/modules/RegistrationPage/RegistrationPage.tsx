import React, { useState } from 'react';
import styles from './RegistrationPage.module.scss';
import { registerUser } from '../../api/api';
import type { ApiError } from '../../types/ApiError';
import { Link, useNavigate } from 'react-router';

export const RegistrationPage = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<null | ApiError>(null);
  const navigate = useNavigate();

  const handleNameChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setName(event.target.value);
  };

  const handleEmailChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setEmail(event.target.value);
  };

  const handlePasswordChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setPassword(event.target.value);
  };

  const handleFormSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError(null);

    if (password.length < 8 || password.length > 32) {
      setError({
        message: 'Validation error.',
        errors: {
          password: 'The password length must be between 8 and 32 characters.',
        },
      });

      return;
    }

    const newUser = {
      name,
      email,
      password,
    };

    const response = await registerUser(newUser);

    if (response.error) {
      setError(response.error);

      return;
    }

    navigate('/check-email');
  };

  return (
    <div className={styles.registrationPage}>
      <div className={styles.container}>
        <div className={styles.header}>
          <h1 className={styles.headerText}>Create your account</h1>
        </div>

        <form className={styles.form} onSubmit={handleFormSubmit}>
          <div className={styles.inputs}>
            <div className={styles.inputContainer}>
              <label htmlFor="name" className={styles.labelText}>
                Name
              </label>
              <input
                type="text"
                name="name"
                id="name"
                placeholder="Enter your name"
                value={name}
                onChange={handleNameChange}
                required
                className={styles.input}
              />
            </div>

            <div className={styles.inputContainer}>
              <label htmlFor="email" className={styles.labelText}>
                Email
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
              <p className={styles.switchText}>
                The password length must be between 8 and 32 characters
              </p>
            </div>
          </div>

          {error && (
            <ul className={styles.errors}>
              {Object.values(error.errors).map((message) => (
                <li key={message}>
                  <p className={styles.errorMessage}>{message}</p>
                </li>
              ))}
            </ul>
          )}

          <button type="submit" className={styles.formButton}>
            Sign Up
          </button>

          <p className={styles.switchText}>
            Already have an account?{' '}
            <Link to={'/login'} className={styles.linkText}>
              Log in
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
};
