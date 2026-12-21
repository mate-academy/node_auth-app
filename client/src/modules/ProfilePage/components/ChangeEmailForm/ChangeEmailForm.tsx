import React, { useState } from 'react';
import { useRequiredAuth } from '../../../../shared/contexts/AuthContext';
import styles from './ChangeEmailForm.module.scss';
import { changeEmail } from '../../../../api/api';

export const ChangeEmailForm = () => {
  const { authData } = useRequiredAuth();
  const [email, setEmail] = useState(authData.user.email);
  const [password, setPassword] = useState('');
  const [isSent, setIsSent] = useState(false);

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

    const response = await changeEmail(password, email, authData.accessToken);

    if (response.error) {
      return;
    }

    setPassword('');
    setIsSent(true);
  };

  return (
    <form className={styles.form} onSubmit={handleFormSubmit}>
      <div className={styles.inputs}>
        <div className={styles.inputContainer}>
          <label htmlFor="email" className={styles.labelText}>
            New email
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
            placeholder="Confirm your password"
            value={password}
            onChange={handlePasswordChange}
            required
            className={styles.input}
          />
        </div>
      </div>

      {isSent && <p>Confirmation link sent to your new email</p>}

      <button type="submit" className={styles.button} disabled={isSent}>
        Save email
      </button>
    </form>
  );
};
