import { renderToStaticMarkup } from 'react-dom/server';
import UserRoundX from 'lucide-react/icons/user-round-x';
import { describe, expect, it } from 'vitest';

import { EmptyState } from './empty-state';
import { ErrorState } from './error-state';

const action = <a href="/contacts">Back</a>;

describe('EmptyState and ErrorState markup', () => {
  it.each([true, false])('EmptyState page=%s', (page) => {
    expect(
      renderToStaticMarkup(
        <EmptyState
          page={page}
          icon={UserRoundX}
          title="Nothing here."
          description="Try again."
          action={action}
        />,
      ),
    ).toMatchSnapshot();
  });

  it('EmptyState without a description', () => {
    expect(
      renderToStaticMarkup(<EmptyState icon={UserRoundX} title="Nothing." />),
    ).toMatchSnapshot();
  });

  it.each([true, false])('ErrorState page=%s', (page) => {
    expect(
      renderToStaticMarkup(
        <ErrorState
          page={page}
          title="Broke."
          description="Retry."
          onRetry={() => undefined}
          action={action}
        />,
      ),
    ).toMatchSnapshot();
  });

  it('ErrorState without actions', () => {
    expect(
      renderToStaticMarkup(<ErrorState title="Broke." description="Retry." />),
    ).toMatchSnapshot();
  });
});
