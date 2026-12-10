import styles from './CheckEmailPage.module.scss';

export const CheckEmailPage = () => {
  return (
    <div className={styles.checkEmailPage}>
      <h1 className={styles.message}>We have sent you an activation link</h1>
      <p className={styles.descr}>Please check your email.</p>
    </div>
  );
};
