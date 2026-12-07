import styles from './ProfilePage.module.scss';

export const ProfilePage = () => {
  return (
    <div className={styles.profilePage}>
      <div className={styles.container}>
        <div className={styles.header}>
          <h1 className={styles.headerText}>Profile Settings</h1>
          <p className={styles.headerDescr}>
            Manage your account settings and preferences
          </p>
        </div>

        <div className={styles.settings}>
          <div className={styles.personalInfo}>
            <h2 className={styles.sectionHeader}>Personal Information</h2>

            <div className={styles.inputContainer}>
              <label htmlFor="name" className={styles.labelText}>
                Name
              </label>
              <input
                type="text"
                name="name"
                id="name"
                className={styles.input}
              />
            </div>

            <div className={styles.inputContainer}>
              <label htmlFor="email" className={styles.labelText}>
                Email address
              </label>
              <input
                type="email"
                name="email"
                id="email"
                className={styles.input}
              />
            </div>
          </div>
          <div className={styles.securitySettings}>asdfasdf</div>
        </div>
      </div>
    </div>
  );
};
