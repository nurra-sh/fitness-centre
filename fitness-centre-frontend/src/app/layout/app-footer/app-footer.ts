import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CLUB } from '../../core/constants/club.constants';

@Component({
  selector: 'app-footer',
  imports: [RouterLink],
  templateUrl: './app-footer.html',
  styleUrl: './app-footer.scss',
})
export class AppFooter {
  readonly club = CLUB;
  readonly year = new Date().getFullYear();
}