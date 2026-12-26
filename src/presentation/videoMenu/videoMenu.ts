import type { Video } from '@/domain/entities/Video';
import { Store } from '@/domain/shared/Store';

/** Which video's "⋮" menu is open (one at a time, for the whole app). */
class VideoMenuStore extends Store<{ video: Video | null }> {
  constructor() {
    super({ video: null });
  }
  open = (video: Video) => this.setState({ video });
  close = () => this.setState({ video: null });
}

export const videoMenu = new VideoMenuStore();
