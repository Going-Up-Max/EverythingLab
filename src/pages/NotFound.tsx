import { Meta } from './common';
import { EmptyState, Btn } from '../components/controls';
import { navigate } from '../lib/router';
import { randomDiscoveryUrl } from '../lib/registry';

export default function NotFound() {
  return (
    <div className="page container">
      <Meta title="Page not found" path="/404" description="That page does not exist - but there is plenty more to explore." />
      <EmptyState glyph="🛸" title="This page drifted off into space">
        <p>We couldn't find what you were looking for.</p>
        <div className="row" style={{ justifyContent: 'center' }}>
          <Btn variant="primary" onClick={() => navigate('/')}>Go home</Btn>
          <Btn variant="accent" icon="shuffle" onClick={() => navigate(randomDiscoveryUrl())}>Surprise me</Btn>
        </div>
      </EmptyState>
    </div>
  );
}
