import React, { useState } from 'react';
import styles from './ForgotPasswordPage.module.scss';
import { requestPasswordChange } from '../../api/api';

export const ForgotPasswordPage = () => {
  const [email, setEmail] = useState('');
  const [isSent, setIsSent] = useState(false);

  const handleEmailChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setEmail(event.target.value);
  };

  const handleFormSubmit = async (
    event: React.SubmitEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    const response = await requestPasswordChange(email);

    if (response.error) {
      return;
    }

    setIsSent(true);
  };

  return (
    <div className={styles.loginPage}>
      <div className={styles.container}>
        <div className={styles.header}>
          <h1 className={styles.headerText}>Request password change</h1>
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
          </div>

          <button type="submit" className={styles.formButton}>
            Request change
          </button>

          {isSent && (
            <p className={styles.switchText}>Please check your email</p>
          )}
        </form>
      </div>
    </div>
  );
};
