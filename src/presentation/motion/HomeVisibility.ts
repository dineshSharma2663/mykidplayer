import { Store } from '@/domain/shared/Store';

/**
 * Knows whether the Home hero and the sky card are on screen, from the scroll
 * offset and measured heights, so their animations can pause when scrolled away.
 * State changes only when a section enters or leaves the screen (not on every scroll).
 */
export class HomeVisibility extends Store<{ hero: boolean; banner: boolean }> {
  private y = 0;
  private heroBottom = 0;
  private windowH = 800;
  private exploreH = 0;
  private bannerH = 320;

  constructor() {
    super({ hero: true, banner: true });
  }

  setFrame(heroBottom: number, windowH: number): void {
    this.heroBottom = heroBottom;
    this.windowH = windowH;
    this.check();
  }

  onScroll = (e: { nativeEvent: { contentOffset: { y: number } } }): void => {
    this.y = e.nativeEvent.contentOffset.y;
    this.check();
  };

  measure = (key: 'explore' | 'banner') => (e: { nativeEvent: { layout: { height: number } } }) => {
    if (key === 'explore') this.exploreH = e.nativeEvent.layout.height;
    else this.bannerH = e.nativeEvent.layout.height;
    this.check();
  };

  private check(): void {
    const bannerTop = this.heroBottom + this.exploreH;
    const hero = this.y < this.heroBottom;
    const banner = this.y + this.windowH > bannerTop && this.y < bannerTop + this.bannerH;
    if (hero !== this.state.hero || banner !== this.state.banner) this.setState({ hero, banner });
  }
}
