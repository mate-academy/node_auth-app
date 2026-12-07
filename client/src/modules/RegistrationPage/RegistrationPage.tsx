import styles from './RegistrationPage.module.scss';

export const RegistrationPage = () => {
  return (
    <div className={styles.registrationPage}>
      <div className={styles.container}>
        <div className={styles.header}>
          <h1 className={styles.headerText}>Create your account</h1>
        </div>

        <form className={styles.form}>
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
                className={styles.input}
              />
            </div>
          </div>

          <button type="submit" className={styles.formButton}>
            Sign Up
          </button>

          <p className={styles.switchText}>
            Already have an account?{' '}
            <a href="." className={styles.linkText}>
              Log in
            </a>
          </p>
        </form>
      </div>
    </div>
  );
};
