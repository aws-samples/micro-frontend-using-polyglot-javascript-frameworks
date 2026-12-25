import axios from 'axios';
import { MDBRow, MDBInputGroup, MDBTypography } from 'mdb-react-ui-kit';
import React from 'react';

import './style.css';

const CHART_FIELDS = ['mobilePhones', 'cameras', 'laptops', 'chairs', 'tables', 'wardrobes', 'jeans', 'shirts', 'shoes'] as const;
type ChartField = typeof CHART_FIELDS[number];
type ChartValues = Record<ChartField, number>;

// '' lets a field be cleared while typing; values become numbers when saved
interface ChartState extends Record<ChartField, number | ''> {
  errorMessage: string;
  // Editing before the saved values arrive would save zeros over them
  loaded: boolean;
  saving: boolean;
}

const backendAPI = process.env.CHARTS_BACKEND_API_URL;

// Listened for by angular-charts-app, which draws the saved values from the event detail
const CHARTS_UPDATE_EVENT = 'CHARTS_UPDATE_EVENT';

// ChartData Props
export type ChartDataProps = { getAuthToken: () => Promise<string> };

// ChartData Component
export class ChartData extends React.Component<ChartDataProps, ChartState> {
  constructor(props: ChartDataProps) {
    super(props);

    this.state = {
      mobilePhones: 0,
      cameras: 0,
      laptops: 0,
      chairs: 0,
      tables: 0,
      wardrobes: 0,
      jeans: 0,
      shirts: 0,
      shoes: 0,
      errorMessage: '',
      loaded: false,
      saving: false
    };

    this.handleChange = this.handleChange.bind(this);
    this.getChartsData = this.getChartsData.bind(this);
    this.saveData = this.saveData.bind(this);
  }

  // Cognito id token for the signed-in user, fetched per request
  async authHeader() {
    const token = await this.props.getAuthToken();
    return { Authorization: `Bearer ${token}` };
  }

  // Get ChartData and update the state. The API derives the user from the token.
  async getChartsData() {
    try {
      const { data, status } = await axios.get(`${backendAPI}/charts`, { headers: await this.authHeader() });
      const values: Partial<ChartValues> = {};
      if (status === 200) {
        CHART_FIELDS.forEach((field) => {
          // Number() also reads rows saved as strings before values were stored as numbers
          const value = Number(data[field]);
          if (Number.isFinite(value)) {
            values[field] = value;
          }
        });
      }
      // 204 means no saved data yet, so the defaults are the right starting point
      this.setState((state) => ({ ...state, ...values, errorMessage: '', loaded: true }));
    } catch (err) {
      console.error('Failed to load charts data', err);
      this.setState({ errorMessage: 'Could not load your saved data. Reload the page to try again.' });
    }
  }

  chartValues(): ChartValues {
    return Object.fromEntries(CHART_FIELDS.map((field) => [field, Number(this.state[field]) || 0])) as ChartValues;
  }

  // Persist chart data to the database using API
  async updateChartsData(values: ChartValues) {
    await axios.post(`${backendAPI}/charts`, values, { headers: await this.authHeader() });
  }

  // Called immediately after a component is mounted
  componentDidMount() {
    void this.getChartsData();
  }

  saveData(event: React.MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    if (!this.state.loaded || this.state.saving) {
      return;
    }
    const values = this.chartValues();
    this.setState({ saving: true });

    this.updateChartsData(values).then(() => {
      this.setState({ errorMessage: '', saving: false });
      window.dispatchEvent(new CustomEvent(CHARTS_UPDATE_EVENT, { detail: values }));
    }).catch((err) => {
      console.error('Failed to save charts data', err);
      this.setState({ errorMessage: 'Could not save the chart data. Please try again.', saving: false });
    });
  }

  // Trigged when change event is detected on the input box
  handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = event.target;
    this.setState({ [name]: value === '' ? '' : Number(value) } as Pick<ChartState, ChartField>);
  }

  // Renders the HTML code
  render() {
    return (
      <><div className='chartsDataApp'>
        <h5 className="text-center chartsDataAppText">Product Categories Data </h5>
        <form className="chartsDataAppForm">
          <fieldset disabled={!this.state.loaded || this.state.saving}>

            <label><MDBTypography variant='h6'>Electronics</MDBTypography></label>
            <MDBRow>
              <MDBInputGroup className='mb-3' textBefore='Mobile Phones'>
                <input className='form-control' type='number' min='0' aria-label="Mobile Phones" name="mobilePhones" value={this.state.mobilePhones} onChange={this.handleChange} />
              </MDBInputGroup>

              <MDBInputGroup className='mb-3' textBefore='Cameras'>
                <input className='form-control' type='number' min='0' aria-label="Cameras" name="cameras" value={this.state.cameras} onChange={this.handleChange} />
              </MDBInputGroup>

              <MDBInputGroup className='mb-3' textBefore='Laptops'>
                <input className='form-control' type='number' min='0' aria-label="Laptops" name="laptops" value={this.state.laptops} onChange={this.handleChange} />
              </MDBInputGroup>
            </MDBRow>

            <label><MDBTypography variant='h6'>Furniture</MDBTypography></label>
            <MDBRow>
              <MDBInputGroup className='mb-3' textBefore='Chairs'>
                <input className='form-control' type='number' min='0' aria-label="Chairs" name="chairs" value={this.state.chairs} onChange={this.handleChange} />
              </MDBInputGroup>

              <MDBInputGroup className='mb-3' textBefore='Tables'>
                <input className='form-control' type='number' min='0' aria-label="Tables" name="tables" value={this.state.tables} onChange={this.handleChange} />
              </MDBInputGroup>

              <MDBInputGroup className='mb-3' textBefore='Wardrobes'>
                <input className='form-control' type='number' min='0' aria-label="Wardrobes" name="wardrobes" value={this.state.wardrobes} onChange={this.handleChange} />
              </MDBInputGroup>
            </MDBRow>

            <label><MDBTypography variant='h6'>Apparel</MDBTypography></label>
            <MDBRow>
              <MDBInputGroup className='mb-3' textBefore='Jeans'>
                <input className='form-control' type='number' min='0' aria-label="Jeans" name="jeans" value={this.state.jeans} onChange={this.handleChange} />
              </MDBInputGroup>

              <MDBInputGroup className='mb-3' textBefore='Shirts'>
                <input className='form-control' type='number' min='0' aria-label="Shirts" name="shirts" value={this.state.shirts} onChange={this.handleChange} />
              </MDBInputGroup>
              <MDBInputGroup className='mb-3' textBefore='Shoes'>
                <input className='form-control' type='number' min='0' aria-label="Shoes" name="shoes" value={this.state.shoes} onChange={this.handleChange} />
              </MDBInputGroup>
            </MDBRow>

            <div className="text-center submitButton">
              <button type="button" className="btn btn-primary" onClick={this.saveData}>Update Chart</button>
            </div>
          </fieldset>
          {this.state.errorMessage && (
            <div className="text-danger text-center mt-2" role="alert">{this.state.errorMessage}</div>
          )}
        </form>
      </div></>
    );
  }
}