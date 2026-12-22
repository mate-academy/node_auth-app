import React, { useState } from 'react';
import { useRequiredAuth } from '../../../../shared/contexts/AuthContext';
import styles from './ChangePasswordForm.module.scss';
import { changePassword } from '../../../../api/api';

export const ChangePasswordForm = () => {
  const { authData, setAuthData } = useRequiredAuth();
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');

  const handleOldPasswordChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    setOldPassword(event.target.value);
  };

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

    const response = await changePassword(
      oldPassword,
      newPassword,
      confirmation,
      authData.accessToken,
    );

    if (response.error) {
      return;
    }

    setAuthData((prev) => (prev ? { ...prev, user: response.data } : null));

    setOldPassword('');
    setNewPassword('');
    setConfirmation('');
  };

  return (
    <form className={styles.form} onSubmit={handleFormSubmit}>
      <div className={styles.inputs}>
        <div className={styles.inputContainer}>
          <label htmlFor="oldPassword" className={styles.labelText}>
            Old password
          </label>
          <input
            type="password"
            name="oldPassword"
            id="oldPassword"
            placeholder="Enter old password"
            value={oldPassword}
            onChange={handleOldPasswordChange}
            required
            className={styles.input}
          />
        </div>

        <div className={styles.inputContainer}>
          <label htmlFor="newPassword" className={styles.labelText}>
            New password
          </label>
          <input
            type="password"
            name="newPassword"
            id="newPassword"
            placeholder="Enter new password"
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
            placeholder="Enter your new password"
            value={confirmation}
            onChange={handleConfirmationChange}
            required
            className={styles.input}
          />
        </div>
      </div>

      <button type="submit" className={styles.button}>
        Create new password
      </button>
    </form>
  );
};
