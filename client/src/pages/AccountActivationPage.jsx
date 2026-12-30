import React, { useContext, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../components/AuthContext';

export const AccountActivationPage = () => {
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const { activate } = useContext(AuthContext);
  const { activationToken } = useParams();
  const navigate = useNavigate();

  const handleActivate = () => {
    if (!activationToken) {
      return;
    }

    setError('');
    setIsLoading(true);

    activate(activationToken)
      .then(() => {
        navigate('/profile', { replace: true });
      })
      .catch((err) => {
        setError(
          err.response?.data?.errors ||
            err.response?.data?.message ||
            'Wrong activation link',
        );
      })
      .finally(() => {
        setIsLoading(false);
      });
  };

  return (
    <section className="box">
      <h1 className="title">Account activation</h1>

      {done && (
        <div className="notification is-success is-light">
          <p>Your account is now active!</p>
          <Link to="/login" className="button is-success mt-3">
            Go to Log in
          </Link>
        </div>
      )}

      {error && <p className="notification is-danger is-light">{error}</p>}

      {!done && !error && (
        <>
          <p className="mb-4">
            Click the button below to confirm your email and activate your
            account.
          </p>
          <button
            type="button"
            onClick={handleActivate}
            disabled={isLoading}
            className={`button is-success has-text-weight-bold ${
              isLoading ? 'is-loading' : ''
            }`}
          >
            Activate account
          </button>
        </>
      )}
    </section>
  );
};
