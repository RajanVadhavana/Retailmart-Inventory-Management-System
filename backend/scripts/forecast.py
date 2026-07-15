import sys
import json
import numpy as np
from sklearn.preprocessing import PolynomialFeatures
from sklearn.linear_model import LinearRegression

def main():
    try:
        raw_input = sys.stdin.read()
        data = json.loads(raw_input)

        if not data or len(data) < 2:
            print(json.dumps([0.0] * 14))
            return

        days = np.array([entry["day"] for entry in data]).reshape(-1, 1)
        quantities = np.array([entry["quantity"] for entry in data])

        poly_features = PolynomialFeatures(degree=2, include_bias=False)
        days_poly = poly_features.fit_transform(days)

        model = LinearRegression()
        model.fit(days_poly, quantities)

        last_day = int(days[-1][0])
        future_days = np.array(range(last_day + 1, last_day + 15)).reshape(-1, 1)
        future_days_poly = poly_features.transform(future_days)

        predictions = model.predict(future_days_poly)

        clamped_predictions = [round(max(0.0, float(p)), 2) for p in predictions]

        print(json.dumps(clamped_predictions))

    except Exception as e:
        sys.stderr.write(f"Forecast error: {str(e)}\n")
        sys.exit(1)

if __name__ == "__main__":
    main()
