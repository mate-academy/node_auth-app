import { logout } from '../../api/api';
import { useRequiredAuth } from '../../shared/contexts/AuthContext';
import { ChangeEmailForm } from './components/ChangeEmailForm';
import { ChangeNameForm } from './components/ChangeNameForm';
import { ChangePasswordForm } from './components/ChangePasswordForm';
import styles from './ProfilePage.module.scss';

export const ProfilePage = () => {
  const { authData, setAuthData } = useRequiredAuth();

  const { name, email } = authData.user;

  const handleLogout = async () => {
    await logout();

    setAuthData(null);
  };

  return (
    <div className={styles.profilePage}>
      <div className={styles.container}>
        <div className={styles.header}>
          <h1 className={styles.headerText}>Profile Settings</h1>
          <p className={styles.headerDescr}>Manage your account settings</p>
        </div>

        <div className={styles.settings}>
          <div className={styles.personalInfo}>
            <h2 className={styles.sectionHeader}>Personal Information</h2>

            <div className={styles.inputContainer}>
              <span className={styles.labelText}>Name</span>
              <span className={styles.labelText}>{name}</span>
            </div>

            <ChangeNameForm />

            <div className={styles.inputContainer}>
              <span className={styles.labelText}>Email address</span>
              <span className={styles.labelText}>{email}</span>
            </div>

            <ChangeEmailForm />

            <ChangePasswordForm />
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className={styles.button}
          >
            Logout
          </button>
        </div>
      </div>
    </div>
  );
};
