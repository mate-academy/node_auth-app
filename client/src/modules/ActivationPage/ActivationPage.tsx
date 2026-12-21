import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { activateUser } from '../../api/api';
import { useAuth } from '../../shared/contexts/AuthContext';

export const ActivationPage = () => {
  const [error, setError] = useState<string | null>(null);
  const { setAuthData } = useAuth();
  const { token } = useParams();

  const isActivating = useRef(false);

  useEffect(() => {
    const fetchActivation = async () => {
      if (isActivating.current) {
        return;
      }

      isActivating.current = true;

      try {
        if (!token) {
          return;
        }

        const activationResponse = await activateUser(token);

        if (activationResponse.error) {
          setError(activationResponse.error.message);

          return;
        }

        setAuthData(activationResponse.data);
      } catch (error) {
        console.error(error);

        setError('Something went wrong...');
      } finally {
        isActivating.current = false;
      }
    };

    fetchActivation();
  }, [token, setAuthData]);

  if (error) {
    return (
      <>
        <h1>{error}</h1>
        <h2>
          <Link to="/registration">Return to registration</Link>
        </h2>
      </>
    );
  }

  return <h1>Activating...</h1>;
};
