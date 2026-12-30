import React, { useState } from 'react';
import { authService } from '../services/authService';
import { Field, Form, Formik } from 'formik';
import { Link } from 'react-router-dom';
import cn from 'classnames';
import { usePageError } from '../hooks/usePageError';

function validateEmail(value) {
  if (!value) {
    return 'Email is required';
  }

  const emailPattern = /^[\w.+-]+@([\w-]+\.){1,3}[\w-]{2,}$/;

  if (!emailPattern.test(value)) {
    return 'Email is not valid';
  }
}

export const ForgotPasswordPage = () => {
  const [error, setError] = usePageError('');
  const [sent, setSent] = useState(false);

  if (sent) {
    return (
      <section className="box">
        <h1 className="title">Check your email</h1>
        <p>We have sent you an email with a link to reset your password.</p>
      </section>
    );
  }

  return (
    <>
      <Formik
        initialValues={{
          email: '',
        }}
        validateOnMount={true}
        onSubmit={({ email }, formikHelpers) => {
          setError('');

          return authService
            .forgotPassword({ email })
            .then(() => {
              setSent(true);
            })
            .catch((err) => {
              if (!err.response?.data) {
                setError(err.message);
                return;
              }

              const { errors, message } = err.response.data;

              if (errors?.email) {
                formikHelpers.setFieldError('email', errors.email);
              } else if (message) {
                setError(message);
              }
            });
        }}
      >
        {({ touched, errors, isSubmitting }) => (
          <Form className="box auth-form">
            <h1 className="title">Reset password</h1>

            <div className="field">
              <label htmlFor="email" className="label">
                Email
              </label>

              <div className="control has-icons-left has-icons-right">
                <Field
                  validate={validateEmail}
                  name="email"
                  type="email"
                  id="email"
                  placeholder="e.g. bobsmith@gmail.com"
                  className={cn('input', {
                    'is-danger': touched.email && errors.email,
                  })}
                />

                <span className="icon is-small is-left">
                  <i className="fa fa-envelope"></i>
                </span>

                {touched.email && errors.email && (
                  <span className="icon is-small is-right has-text-danger">
                    <i className="fas fa-exclamation-triangle"></i>
                  </span>
                )}
              </div>

              {touched.email && errors.email && (
                <p className="help is-danger">{errors.email}</p>
              )}
            </div>

            <div className="field">
              <button
                type="submit"
                className={cn('button is-success has-text-weight-bold', {
                  'is-loading': isSubmitting,
                })}
                disabled={isSubmitting || Boolean(errors.email)}
              >
                Send reset link
              </button>
            </div>

            <p>
              Remembered your password? <Link to="/login">Log in</Link>
            </p>
          </Form>
        )}
      </Formik>

      {error && <p className="notification is-danger is-light">{error}</p>}
    </>
  );
};
