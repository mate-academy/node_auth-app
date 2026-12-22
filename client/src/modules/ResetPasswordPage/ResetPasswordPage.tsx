import type React from 'react';
import styles from './ResetPasswordPage.module.scss';
import { useState } from 'react';
import { resetPassword } from '../../api/api';
import { Link, useParams } from 'react-router';

export const ResetPasswordPage = () => {
  const { token } = useParams();
  const [newPassword, setNewPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [hasChanged, setHasChanged] = useState(false);

  const handleNewPasswordChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    setNewPassword(event.target.value);
  };

  const handleConfirmationChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    setConfirmation(event.target.value);
  };

  const handleFormSubmit = async (
    event: React.SubmitEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    if (!token) {
      return;
    }

    const response = await resetPassword(newPassword, confirmation, token);

    if (response.error) {
      return;
    }

    setHasChanged(true);
  };

  return (
    <div className={styles.loginPage}>
      <div className={styles.container}>
        <div className={styles.header}>
          <h1 className={styles.headerText}>Confirm your new password</h1>
        </div>

        <form className={styles.form} onSubmit={handleFormSubmit}>
          <div className={styles.inputs}>
            <div className={styles.inputContainer}>
              <label htmlFor="newPassword" className={styles.labelText}>
                New password
              </label>
              <input
                type="password"
                name="newPassword"
                id="newPassword"
                placeholder="Enter your new password"
                value={newPassword}
                onChange={handleNewPasswordChange}
                required
                className={styles.input}
              />
            </div>

            <div className={styles.inputContainer}>
              <label htmlFor="confirmation" className={styles.labelText}>
                Confirm new password
              </label>
              <input
                type="password"
                name="confirmation"
                id="confirmation"
                placeholder="Confirm new password"
                value={confirmation}
                onChange={handleConfirmationChange}
                required
                className={styles.input}
              />
            </div>
          </div>

          <button type="submit" className={styles.formButton}>
            Change password
          </button>

          {hasChanged && (
            <p className={styles.switchText}>
              Password successfully changed!{' '}
              <Link to={'/login'} className={styles.linkText}>
                Return to login
              </Link>
            </p>
          )}
        </form>
      </div>
    </div>
  );
};
