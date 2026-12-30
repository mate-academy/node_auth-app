import React, { useState } from 'react';
import { Formik, Form, Field } from 'formik';
import { Link, useParams } from 'react-router-dom';
import cn from 'classnames';

import { usePageError } from '../hooks/usePageError';
import { authService } from '../services/authService';

function validatePassword(value) {
  if (!value) {
    return 'Password is required';
  }

  if (value.length < 6) {
    return 'At least 6 characters';
  }
}

export const ResetPasswordPage = () => {
  const { resetToken } = useParams();
  const [error, setError] = usePageError('');
  const [success, setSuccess] = useState(false);

  if (success) {
    return (
      <section className="box">
        <h1 className="title">Password changed</h1>
        <p>Your password has been successfully updated.</p>
        <Link to="/login" className="button is-success">
          Go to Log in
        </Link>
      </section>
    );
  }

  return (
    <>
      <Formik
        initialValues={{
          password: '',
          confirmPassword: '',
        }}
        validateOnMount={true}
        onSubmit={({ password, confirmPassword }, formikHelpers) => {
          setError('');

          return authService
            .resetPassword(resetToken, { password, confirmPassword })
            .then(() => {
              setSuccess(true);
            })
            .catch((err) => {
              if (!err.response?.data) {
                setError(err.message);
                return;
              }

              const { errors, message } = err.response.data;

              if (errors?.password) {
                formikHelpers.setFieldError('password', errors.password);
              }

              if (errors?.confirmPassword) {
                formikHelpers.setFieldError(
                  'confirmPassword',
                  errors.confirmPassword,
                );
              }

              if (message && !errors?.password && !errors?.confirmPassword) {
                setError(message);
              }
            });
        }}
      >
        {({ values, touched, errors, isSubmitting }) => (
          <Form className="box auth-form">
            <h1 className="title">Set new password</h1>

            <div className="field">
              <label htmlFor="password" className="label">
                New password
              </label>
              {/* <p class="help">This is a help text</p> */}

              <div className="control has-icons-left has-icons-right">
                <Field
                  validate={validatePassword}
                  name="password"
                  type="password"
                  id="password"
                  placeholder="*******"
                  className={cn('input', {
                    'is-danger': touched.password && errors.password,
                  })}
                />

                <span className="icon is-small is-left">
                  <i className="fa fa-lock"></i>
                </span>

                {touched.password && errors.password && (
                  <span className="icon is-small is-right has-text-danger">
                    <i className="fas fa-exclamation-triangle"></i>
                  </span>
                )}
              </div>

              {touched.password && errors.password ? (
                <p className="help is-danger">{errors.password}</p>
              ) : (
                <p className="help">At least 6 characters</p>
              )}
            </div>

            <div className="field">
              <label htmlFor="confirmPassword" className="label">
                Confirm password
              </label>

              <div className="control has-icons-left has-icons-right">
                <Field
                  validate={(value) => {
                    if (!value) {
                      return 'Please confirm your password';
                    }
                    if (value !== values.password) {
                      return 'Passwords do not match';
                    }
                  }}
                  name="confirmPassword"
                  type="password"
                  id="confirmPassword"
                  placeholder="*******"
                  className={cn('input', {
                    'is-danger':
                      touched.confirmPassword && errors.confirmPassword,
                  })}
                />
                <span className="icon is-small is-left">
                  <i className="fa fa-lock"></i>
                </span>
              </div>
              {touched.confirmPassword && errors.confirmPassword && (
                <p className="help is-danger">{errors.confirmPassword}</p>
              )}
            </div>

            <div className="field">
              <button
                type="submit"
                className={cn('button is-success has-text-weight-bold', {
                  'is-loading': isSubmitting,
                })}
                disabled={
                  isSubmitting ||
                  Boolean(errors.password || errors.confirmPassword)
                }
              >
                Save new password
              </button>
            </div>
          </Form>
        )}
      </Formik>

      {error && <p className="notification is-danger is-light">{error}</p>}
    </>
  );
};
