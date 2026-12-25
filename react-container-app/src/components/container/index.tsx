import 'mdb-react-ui-kit/dist/css/mdb.min.css';
import '@fortawesome/fontawesome-free/css/all.min.css';
import { MDBContainer, MDBCol } from 'mdb-react-ui-kit';
import '@aws-amplify/ui-react/styles.css';
import React, { Suspense } from 'react';
import { RemoteBoundary } from './remote-boundary';
import './style.css';

/* ***************Importing Micro-frontend App Components ********
************************** Lazy Load *****************************/

//Importing React Charts Data App
const ChartDataApp = React.lazy(() => import('reactChartsDataApp/ChartData').then(({ ChartData }) => ({ default: ChartData })));

//Importing Angular Charts App
const ChartsApp = React.lazy(() => import('../../utils/external-angular-app'));

export type ContainerProps = { getAuthToken: () => Promise<string> };

class Container extends React.Component<ContainerProps> {
  render() {
    return (
      <><div className="ContainerHeader"> <i>@React Container App</i> </div>
        <MDBContainer className='fluid mainContainer'>
          <div className="d-flex align-items-start bg-light mb-1">
            <MDBCol className="ReactAppColumn">
              <div className="ReactAppHeader">
                <i>@React App</i>
              </div>
              <RemoteBoundary name="React Charts Data App">
                <Suspense fallback={<div>loading...</div>}>
                  <ChartDataApp getAuthToken={this.props.getAuthToken}/>
                </Suspense>
              </RemoteBoundary>
            </MDBCol>
            <MDBCol className="AngularAppColumn">
              <div className="AngularAppHeader">
                <i>@Angular App</i>
              </div>
              <RemoteBoundary name="Angular Charts App">
                <Suspense fallback={<div>loading...</div>}>
                  <ChartsApp getAuthToken={this.props.getAuthToken}/>
                </Suspense>
              </RemoteBoundary>
            </MDBCol>
          </div>
        </MDBContainer></>

    );
  }
}

export default Container;
