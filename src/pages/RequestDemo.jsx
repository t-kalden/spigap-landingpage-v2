import React from 'react';
import { useForm, ValidationError } from '@formspree/react';
import { EditorialHero } from '../components/EditorialSections';

const FORM_ID = import.meta.env.VITE_FORMSPREE_FORM_ID;

export default function RequestDemo() {
  const [state, handleSubmit] = useForm(FORM_ID);

  return (
    <main className="editorial-page">
      <EditorialHero
        eyebrow="REQUEST A DEMO"
        title="See the supply path more clearly."
        description="Tell us what your team wants to investigate. We'll tailor the conversation to your workflow."
      />

      <section className="demo-editorial">
        <div className="site-container demo-editorial-layout grid grid-cols-1 items-start gap-10 lg:grid-cols-[1fr_minmax(350px,490px)] lg:gap-20">
          <div className="demo-editorial-copy">
            <p className="feature-kicker">LET'S TALK</p>
            <h2>Start with your questions.</h2>
            <p>
              Explore how monitoring, mapping, replay, and deal economics could
              help your team connect the evidence behind programmatic decisions.
            </p>
            <div className="demo-points">
              <span><b>01</b> Share your priorities</span>
              <span><b>02</b> Walk through the workflow</span>
              <span><b>03</b> See the next steps</span>
            </div>
          </div>

          <div className="demo-editorial-form">
            <h2>Request a demo</h2>
            <p>Share a few details to get started.</p>

            {state.succeeded ? (
              <div className="form-notice" role="status">
                <strong>Thank you for reaching out.</strong>
                <p>We received your demo request and will be in touch.</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit}>
                <label>
                  Full name
                  <input
                    name="name"
                    type="text"
                    autoComplete="name"
                    required
                  />
                </label>
                <ValidationError
                  field="name"
                  prefix="Name"
                  errors={state.errors}
                />

                <label>
                  Work email
                  <input
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                  />
                </label>
                <ValidationError
                  field="email"
                  prefix="Email"
                  errors={state.errors}
                />
                <label>
                  Phone number
                  <input
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    required
                  />
                </label>
                <ValidationError
                  field="phone"
                  prefix="Phone"
                  errors={state.errors}
                />
                <label>
                  Company
                  <input
                    name="company"
                    type="text"
                    autoComplete="organization"
                    required
                  />
                </label>
                <ValidationError
                  field="company"
                  prefix="Company"
                  errors={state.errors}
                />

                <label>
                  What would you like to discuss?
                  <textarea name="message" rows="4" />
                </label>
                <ValidationError
                  field="message"
                  prefix="Message"
                  errors={state.errors}
                />

                <ValidationError errors={state.errors} />

                <button
                  className="button"
                  type="submit"
                  disabled={state.submitting}
                >
                  {state.submitting ? 'Sending…' : 'Request a Demo'}
                  {!state.submitting && <span aria-hidden="true"> →</span>}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}