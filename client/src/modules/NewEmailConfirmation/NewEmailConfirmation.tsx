import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { confirmNewEmail } from '../../api/api';

export const NewEmailConfirmation = () => {
  const { token } = useParams();
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isConfirming = useRef(false);

  useEffect(() => {
    const fetchNeEmailConfirmation = async () => {
      if (isConfirming.current) {
        return;
      }

      isConfirming.current = true;

      try {
        if (!token) {
          setError('Token is missing');

          return;
        }

        const confirmationResponse = await confirmNewEmail(token);

        if (confirmationResponse.error) {
          setError('Something went wrong');

          return;
        }

        setIsSuccess(true);
      } catch (error) {
        setError('Something went wrong');

        console.error(error);
      } finally {
        isConfirming.current = false;
      }
    };

    fetchNeEmailConfirmation();
  }, [token]);

  if (error) {
    return (
      <>
        <h1>{error}</h1>
        <Link to="/profile">Return to profile</Link>
      </>
    );
  }

  if (isSuccess) {
    return (
      <>
        <h1>Email updated!</h1>
        <h2>
          <Link to="/profile">Return to profile</Link>
        </h2>
      </>
    );
  }

  return <h1>Confirming...</h1>;
};
