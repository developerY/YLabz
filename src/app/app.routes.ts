import {Routes} from '@angular/router';
import {OverviewComponent} from './pages/overview';
import {PlatformsComponent} from './pages/platforms';
import {ProjectsComponent} from './pages/projects';
import {ResearchComponent} from './pages/research';
import {AboutComponent} from './pages/about';
import {ChessComponent} from './pages/chess';
import {ContactComponent} from './pages/contact';

export const routes: Routes = [
  {path: '', component: OverviewComponent, pathMatch: 'full'},
  {path: 'platforms', component: PlatformsComponent},
  {path: 'projects', component: ProjectsComponent},
  {path: 'chess', component: ChessComponent},
  {path: 'research', component: ResearchComponent},
  {path: 'about', component: AboutComponent},
  {path: 'contact', component: ContactComponent},
  {path: '**', redirectTo: ''}
];

