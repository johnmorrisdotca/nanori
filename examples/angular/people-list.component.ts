import { Component, Input, type OnChanges, signal } from "@angular/core";
import { type Person, people } from "@johnmorrisdotca/nanori";

@Component({
  selector: "app-people-list",
  standalone: true,
  template: `
    <ul id="people" lang="ja">
      @for (one of rows(); track one.name.kanji + one.name.hiragana) {
        <li>{{ one.name.kanji }} {{ one.name.romaji }}</li>
      }
    </ul>
  `,
})
export class PeopleListComponent implements OnChanges {
  @Input() seed = "demo";
  readonly rows = signal<readonly Person[]>(this.make());

  ngOnChanges(): void {
    this.rows.set(this.make());
  }

  private make(): Person[] {
    return people({ count: 5, seed: this.seed, today: "2026-12-07" });
  }
}
