import axios from 'axios';
import { MDBRow, MDBInputGroup, MDBTypography, MDBBtn } from 'mdb-react-ui-kit';
import React from 'react';

import './style.css';

const CHART_FIELDS = ['mobilePhones', 'cameras', 'laptops', 'chairs', 'tables', 'wardrobes', 'jeans', 'shirts', 'shoes'] as const;
type ChartField = typeof CHART_FIELDS[number];
type ChartValues = Record<ChartField, number>;

// '' lets a field be cleared while typing; values become numbers when saved
interface ChartState extends Record<ChartField, number | ''> {
  errorMessage: string;
}

const backendAPI = process.env.CHARTS_BACKEND_API_URL;

// ChartData Props
export type ChartDataProps = { user?: any; getAuthToken: () => Promise<string> };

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
      errorMessage: ''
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
      if (status === 200) {
        const values: Partial<ChartValues> = {};
        CHART_FIELDS.forEach((field) => {
          // Number() also reads rows saved as strings before values were stored as numbers
          const value = Number(data[field]);
          if (Number.isFinite(value)) {
            values[field] = value;
          }
        });
        this.setState((state) => ({ ...state, ...values, errorMessage: '' }));
      }
    } catch (err) {
      console.error('Failed to load charts data', err);
      this.setState({ errorMessage: 'Could not load your saved data.' });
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

  saveData(event) {
    event.preventDefault();
    const values = this.chartValues();

    this.updateChartsData(values).then(() => {
      this.setState({ errorMessage: '' });
      // Tells the Angular app to refresh its charts
      window.dispatchEvent(new CustomEvent('CHARTS_UPDATE_EVENT', { detail: values }));
    }).catch((err) => {
      console.error('Failed to save charts data', err);
      this.setState({ errorMessage: 'Could not save the chart data. Please try again.' });
    });
  }

  // Trigged when change event is detected on the input box
  handleChange(event) {
    const { name, value } = event.target;
    this.setState({ [name]: value === '' ? '' : Number(value) } as Pick<ChartState, ChartField>);
  }

  // Renders the HTML code
  render() {
    return (
      <><div className='chartsDataApp'>
        <h5 className="text-center chartsDataAppText">Product Categories Data </h5>
        <form className="chartsDataAppForm">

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

          <label><MDBTypography variant='h6'>Furnitures</MDBTypography></label>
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

          <label><MDBTypography variant='h6'>Apparels</MDBTypography></label>
          <MDBRow>
            <MDBInputGroup className='mb-3' textBefore='Jeans'>
              <input className='form-control' type='number' min='0' aria-label="Jeans" name="jeans" value={this.state.jeans} onChange={this.handleChange} />
            </MDBInputGroup>

            <MDBInputGroup className='mb-3' textBefore='Shirts'>
              <input className='form-control' type='number' min='0' aria-label="Shirts" name="shirts" value={this.state.shirts} onChange={this.handleChange} />
            </MDBInputGroup>
            <MDBInputGroup className='mb-3' textBefore='shoes'>
              <input className='form-control' type='number' min='0' aria-label="Shoes" name="shoes" value={this.state.shoes} onChange={this.handleChange} />
            </MDBInputGroup>
          </MDBRow>

          <div className="text-center submitButton">
            <button type="button" className="btn btn-primary" onClick={this.saveData}>Update Chart</button>
          </div>
          {this.state.errorMessage && (
            <div className="text-danger text-center mt-2" role="alert">{this.state.errorMessage}</div>
          )}
        </form>
      </div></>
    );
  }
}