import React, { useContext, useState } from 'react';
import { AuthContext } from '../components/AuthContext';
import { Form, Field, Formik } from 'formik';
import cn from 'classnames';
import { httpClient } from '../http/httpClient';

export const ProfilePage = () => {
  const { user, setUser } = useContext(AuthContext);
  const [statusMessage, setStatusMessage] = useState('');

  return (
    <div className="container">
      <h1 className="title">Profile</h1>
      <p className="subtitle">
        Current email: <strong>{user?.email}</strong>
      </p>

      {statusMessage && (
        <div className="notification is-success is-light">{statusMessage}</div>
      )}

      <Formik
        enableReinitialize
        initialValues={{ name: user?.name || '' }}
        onSubmit={({ name }, { setFieldError }) => {
          setStatusMessage('');
          return httpClient
            .patch('/users/profile/name', { name })
            .then((updatedUser) => {
              setUser(updatedUser);
              setStatusMessage('Name updated successfully');
            })
            .catch((err) => {
              const fieldError = err.response?.data?.errors?.name;

              if (fieldError) {
                setFieldError('name', fieldError);
              }
            });
        }}
      >
        {({ errors, isSubmitting }) => (
          <Form className="box">
            <h2 className="title is-5">Change name</h2>
            <div className="field">
              <label htmlFor="name" className="label">
                Name
              </label>
              <Field
                name="name"
                id="name"
                className={cn('input', {
                  'is-danger': errors.name,
                })}
              />
              {errors.name && <p className="help is-danger">{errors.name}</p>}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className={cn('button is-success', {
                'is-loading': isSubmitting,
              })}
            >
              Save name
            </button>
          </Form>
        )}
      </Formik>

      <Formik
        enableReinitialize
        initialValues={{
          oldPassword: '',
          newPassword: '',
          confirmPassword: '',
        }}
        onSubmit={(values, { resetForm, setFieldError }) => {
          setStatusMessage('');
          return httpClient
            .patch('/users/profile/password', values)
            .then(() => {
              resetForm();
              setStatusMessage('Password changed successfully');
            })
            .catch((err) => {
              const fieldError = err.response?.data?.errors || {};

              Object.entries(fieldError).forEach(([field, msg]) => {
                setFieldError(field, msg);
              });
            });
        }}
      >
        {({ errors, isSubmitting }) => (
          <Form className="box">
            <h2 className="title is-5">Change password</h2>
            <div className="field">
              <label htmlFor="oldPassword" className="label">
                Current password
              </label>
              <Field
                name="oldPassword"
                type="password"
                id="oldPassword"
                className={cn('input', {
                  'is-danger': errors.oldPassword,
                })}
              />
              {errors.oldPassword && (
                <p className="help is-danger">{errors.oldPassword}</p>
              )}
            </div>

            <div className="field">
              <label htmlFor="newPassword" className="label">
                New password
              </label>
              <Field
                name="newPassword"
                type="password"
                id="newPassword"
                className={cn('input', {
                  'is-danger': errors.newPassword,
                })}
              />
              {errors.newPassword && (
                <p className="help is-danger">{errors.newPassword}</p>
              )}
            </div>

            <div className="field">
              <label htmlFor="confirmPassword" className="label">
                Confirm password
              </label>
              <Field
                name="confirmPassword"
                type="password"
                id="confirmPassword"
                className={cn('input', {
                  'is-danger': errors.confirmPassword,
                })}
              />
              {errors.confirmPassword && (
                <p className="help is-danger">{errors.confirmPassword}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className={cn('button is-success', {
                'is-loading': isSubmitting,
              })}
            >
              Update password
            </button>
          </Form>
        )}
      </Formik>

      <Formik
        initialValues={{
          newEmail: '',
          password: '',
        }}
        onSubmit={(values, { resetForm, setFieldError }) => {
          setStatusMessage('');
          return httpClient
            .patch('/users/profile/email', values)
            .then(() => {
              resetForm();
              setStatusMessage(
                'Email updated! Please check your new email to confirm it.',
              );
            })
            .catch((err) => {
              const fieldError = err.response?.data?.errors || {};

              Object.entries(fieldError).forEach(([field, msg]) => {
                setFieldError(field, msg);
              });
            });
        }}
      >
        {({ errors, isSubmitting }) => (
          <Form className="box">
            <h2 className="title is-5">Change email</h2>
            <div className="field">
              <label htmlFor="newEmail" className="label">
                New email
              </label>
              <Field
                name="newEmail"
                type="email"
                id="newEmail"
                className={cn('input', {
                  'is-danger': errors.newEmail,
                })}
              />
              {errors.newEmail && (
                <p className="help is-danger">{errors.newEmail}</p>
              )}
            </div>

            <div className="field">
              <label htmlFor="password" className="label">
                Current password
              </label>
              <Field
                name="password"
                type="password"
                id="password"
                className={cn('input', {
                  'is-danger': errors.password,
                })}
              />
              {errors.password && (
                <p className="help is-danger">{errors.password}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className={cn('button is-success', {
                'is-loading': isSubmitting,
              })}
            >
              Change email
            </button>
          </Form>
        )}
      </Formik>
    </div>
  );
};
