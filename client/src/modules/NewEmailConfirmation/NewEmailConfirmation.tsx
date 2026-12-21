import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { confirmNewEmail } from '../../api/api';

export const NewEmailConfirmation = () => {
  const { token } = useParams();
  const [isSuccess, setIsSuccess] = useState(false);

  const isConfirming = useRef(false);

  useEffect(() => {
    const fetchNeEmailConfirmation = async () => {
      if (isConfirming.current) {
        return;
      }

      isConfirming.current = true;

      try {
        if (!token) {
          return;
        }

        const confirmationResponse = await confirmNewEmail(token);

        if (confirmationResponse.error) {
          return;
        }

        setIsSuccess(true);
      } catch (error) {
        console.error(error);
      } finally {
        isConfirming.current = false;
      }
    };

    fetchNeEmailConfirmation();
  }, [token]);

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
