import React, { useState } from 'react';
import { useRequiredAuth } from '../../../../shared/contexts/AuthContext';
import styles from './ChangeNameForm.module.scss';
import { changeName } from '../../../../api/api';

export const ChangeNameForm = () => {
  const { authData, setAuthData } = useRequiredAuth();
  const [name, setName] = useState(authData.user.name);

  const handleNameChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setName(event.target.value);
  };

  const handleFormSubmit = async (
    event: React.SubmitEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    const response = await changeName(name, authData.accessToken);

    if (response.error) {
      return;
    }

    setAuthData((prev) => (prev ? { ...prev, user: response.data } : null));
  };

  return (
    <form className={styles.form} onSubmit={handleFormSubmit}>
      <div className={styles.inputs}>
        <div className={styles.inputContainer}>
          <label htmlFor="name" className={styles.labelText}>
            Change name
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
      </div>

      <button type="submit" className={styles.button}>
        Save name
      </button>
    </form>
  );
};
