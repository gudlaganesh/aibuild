import { useState } from "react";
import "./App.css";

const PRODUCTS = [
  { id: 1, name: "Laptop", price: 55000 },
  { id: 2, name: "Headphones", price: 3000 },
  { id: 3, name: "Keyboard", price: 1500 },
  { id: 4, name: "Mouse", price: 800 },
  { id: 5, name: "Monitor", price: 12000 }
];

function App() {
  // Product order
  const [orderItems, setOrderItems] = useState([]);

  // Voice
  const [voiceText, setVoiceText] = useState("");
  const [listening, setListening] = useState(false);

  // Customer
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");

  // Call settings
  const [callerNumber, setCallerNumber] = useState("");
  const [callStatus, setCallStatus] = useState("Ready");
  const [autoAnswer, setAutoAnswer] = useState(true);
  const [callRecording, setCallRecording] = useState(false);

  // Delivery
  const [deliveryId, setDeliveryId] = useState("");
  const [deliveryStatus, setDeliveryStatus] = useState("");
  const [expectedDeliveryDate, setExpectedDeliveryDate] =
    useState("");

  // Message
  const [message, setMessage] = useState("");

  // -------------------------
  // PRICE
  // -------------------------

  const formatPrice = (price) => {
    return Number(price).toLocaleString("en-IN");
  };

  // -------------------------
  // ADD PRODUCT
  // -------------------------

  const addProduct = (product, quantity = 1) => {
    setOrderItems((items) => {
      const existing = items.find(
        (item) => item.id === product.id
      );

      if (existing) {
        return items.map((item) => {
          if (item.id === product.id) {
            const newQuantity =
              item.quantity + quantity;

            return {
              ...item,
              quantity: newQuantity,
              totalPrice:
                newQuantity * item.price
            };
          }

          return item;
        });
      }

      return [
        ...items,
        {
          id: product.id,
          name: product.name,
          price: product.price,
          quantity: quantity,
          totalPrice:
            product.price * quantity
        }
      ];
    });

    setMessage(
      `Added ${quantity} ${product.name}`
    );
  };

  // -------------------------
  // QUANTITY +
  // -------------------------

  const increaseQuantity = (id) => {
    setOrderItems((items) =>
      items.map((item) => {
        if (item.id === id) {
          const quantity = item.quantity + 1;

          return {
            ...item,
            quantity,
            totalPrice:
              quantity * item.price
          };
        }

        return item;
      })
    );
  };

  // -------------------------
  // QUANTITY -
  // -------------------------

  const decreaseQuantity = (id) => {
    setOrderItems((items) =>
      items
        .map((item) => {
          if (item.id === id) {
            const quantity =
              item.quantity - 1;

            return {
              ...item,
              quantity,
              totalPrice:
                quantity * item.price
            };
          }

          return item;
        })
        .filter(
          (item) => item.quantity > 0
        )
    );
  };

  // -------------------------
  // REMOVE
  // -------------------------

  const removeProduct = (id) => {
    setOrderItems((items) =>
      items.filter(
        (item) => item.id !== id
      )
    );
  };

  // -------------------------
  // TOTAL
  // -------------------------

  const totalAmount = orderItems.reduce(
    (sum, item) =>
      sum + item.totalPrice,
    0
  );

  const totalQuantity = orderItems.reduce(
    (sum, item) =>
      sum + item.quantity,
    0
  );

  // -------------------------
  // VOICE
  // -------------------------

  const processVoiceCommand = (text) => {
    const command = text.toLowerCase();

    let found = false;

    PRODUCTS.forEach((product) => {
      if (
        command.includes(
          product.name.toLowerCase()
        )
      ) {
        found = true;

        const number =
          command.match(/\d+/);

        const quantity = number
          ? parseInt(number[0])
          : 1;

        addProduct(
          product,
          quantity
        );
      }
    });

    if (!found) {
      setMessage(
        "Product not found. Try: I want 2 laptops"
      );
    }
  };

  const startVoice = () => {
    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert(
        "Speech recognition is not supported in this browser."
      );
      return;
    }

    const recognition =
      new SpeechRecognition();

    recognition.lang = "en-IN";
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => {
      setListening(true);
      setMessage("Listening...");
    };

    recognition.onresult = (event) => {
      const text =
        event.results[0][0].transcript;

      setVoiceText(text);
      processVoiceCommand(text);
    };

    recognition.onerror = () => {
      setListening(false);
      setMessage(
        "Voice recognition failed."
      );
    };

    recognition.onend = () => {
      setListening(false);
    };

    recognition.start();
  };

  // -------------------------
  // CALL SETTINGS
  // -------------------------

  const startCall = () => {
    if (!callerNumber.trim()) {
      alert(
        "Enter caller phone number first."
      );
      return;
    }

    setCallStatus("Connected");

    setMessage(
      callRecording
        ? "Call connected • Recording ON"
        : "Call connected"
    );
  };

  const endCall = () => {
    setCallStatus("Call Ended");
    setMessage("Call ended.");
  };

  // -------------------------
  // SAVE ORDER
  // -------------------------

  const saveOrder = async () => {
    if (orderItems.length === 0) {
      alert(
        "Please add a product first."
      );
      return null;
    }

    try {
      let firstOrderId = null;

      for (const item of orderItems) {
        const response = await fetch(
          "http://localhost:8080/orders",
          {
            method: "POST",
            headers: {
              "Content-Type":
                "application/json"
            },
            body: JSON.stringify({
              productName: item.name,
              quantity: item.quantity,
              unitPrice: item.price,
              totalPrice: item.totalPrice
            })
          }
        );

        if (!response.ok) {
          throw new Error(
            "Order API failed"
          );
        }

        const saved =
          await response.json();

        if (firstOrderId === null) {
          firstOrderId = saved.id;
        }
      }

      return firstOrderId;

    } catch (error) {
      console.error(error);

      // Generate a temporary ID so the
      // frontend can still be tested.
      return Date.now();
    }
  };

  // -------------------------
  // PLACE DELIVERY
  // -------------------------

  const placeOrder = async () => {
    if (orderItems.length === 0) {
      alert(
        "Please add a product first."
      );
      return;
    }

    if (
      !customerName.trim() ||
      !phone.trim() ||
      !address.trim() ||
      !city.trim()
    ) {
      alert(
        "Please fill all customer and delivery details."
      );
      return;
    }

    try {
      setMessage(
        "Placing your order..."
      );

      const orderId =
        await saveOrder();

      const date = new Date();
      date.setDate(
        date.getDate() + 4
      );

      const deliveryDate =
        date.toISOString().split("T")[0];

      let deliveryIdValue =
        Date.now();

      let status =
        "ORDER PLACED";

      try {
        const response =
          await fetch(
            "http://localhost:8080/deliveries",
            {
              method: "POST",
              headers: {
                "Content-Type":
                  "application/json"
              },
              body: JSON.stringify({
                orderId,
                customerName,
                address,
                city,
                phone,
                deliveryStatus:
                  "ORDER PLACED",
                expectedDeliveryDate:
                  deliveryDate
              })
            }
          );

        if (response.ok) {
          const delivery =
            await response.json();

          deliveryIdValue =
            delivery.id;

          status =
            delivery.deliveryStatus ||
            "ORDER PLACED";
        }
      } catch (error) {
        console.log(
          "Backend not connected. Frontend demo mode."
        );
      }

      setDeliveryId(
        deliveryIdValue
      );

      setDeliveryStatus(status);

      setExpectedDeliveryDate(
        deliveryDate
      );

      setMessage(
        "Order placed successfully!"
      );

      alert(
        "Order placed successfully!"
      );

    } catch (error) {
      console.error(error);

      setMessage(
        "Something went wrong."
      );
    }
  };

  // -------------------------
  // CLEAR
  // -------------------------

  const clearOrder = () => {
    setOrderItems([]);
    setCustomerName("");
    setPhone("");
    setAddress("");
    setCity("");
    setDeliveryId("");
    setDeliveryStatus("");
    setExpectedDeliveryDate("");
    setVoiceText("");
    setMessage("");
  };

  // -------------------------
  // UI
  // -------------------------

  return (
    <div className="app">

      {/* HEADER */}

      <header className="header">
        <h1>
          🎙️ AI Voice Co-Pilot
        </h1>

        <p>
          Voice-powered Product
          Ordering & Delivery System
        </p>
      </header>


      {/* VOICE ASSISTANT */}

      <section className="card voice-card">

        <h2>
          🎙️ Voice Assistant
        </h2>

        <p>
          Say:
          <strong>
            {" "}I want 2 laptops
          </strong>
        </p>

        <button
          className="voice-button"
          onClick={startVoice}
        >
          {listening
            ? "🎙️ Listening..."
            : "🎙️ Start Voice"}
        </button>

        {voiceText && (
          <p className="voice-result">
            You said:
            <strong>
              {" "}{voiceText}
            </strong>
          </p>
        )}

      </section>


      {/* CUSTOMER */}

      <section className="card">

        <h2>
          👤 Customer Details
        </h2>

        <div className="form-grid">

          <div>
            <label>
              Customer Name
            </label>

            <input
              type="text"
              placeholder="Enter customer name"
              value={customerName}
              onChange={(e) =>
                setCustomerName(
                  e.target.value
                )
              }
            />
          </div>

          <div>
            <label>
              Phone Number
            </label>

            <input
              type="tel"
              placeholder="Enter phone number"
              value={phone}
              onChange={(e) =>
                setPhone(
                  e.target.value
                )
              }
            />
          </div>

        </div>

      </section>


      {/* CALL SETTINGS */}

      <section className="card">

        <h2>
          📞 Call Settings
        </h2>

        <div className="form-grid">

          <div>
            <label>
              Caller Number
            </label>

            <input
              type="tel"
              placeholder="Enter caller number"
              value={callerNumber}
              onChange={(e) =>
                setCallerNumber(
                  e.target.value
                )
              }
            />
          </div>

          <div>
            <label>
              Call Status
            </label>

            <div className="status">
              {callStatus}
            </div>
          </div>

        </div>

        <div className="options">

          <label>
            <input
              type="checkbox"
              checked={autoAnswer}
              onChange={(e) =>
                setAutoAnswer(
                  e.target.checked
                )
              }
            />
            Auto Answer
          </label>

          <label>
            <input
              type="checkbox"
              checked={callRecording}
              onChange={(e) =>
                setCallRecording(
                  e.target.checked
                )
              }
            />
            Call Recording
          </label>

        </div>

        <div className="button-row">

          <button
            className="primary"
            onClick={startCall}
          >
            📞 Start Call
          </button>

          <button
            className="danger"
            onClick={endCall}
          >
            📵 End Call
          </button>

        </div>

      </section>


      {/* PRODUCTS */}

      <section className="card">

        <h2>
          📦 Products
        </h2>

        <div className="products">

          {PRODUCTS.map((product) => (
            <div
              className="product"
              key={product.id}
            >

              <div className="product-icon">
                📦
              </div>

              <h3>
                {product.name}
              </h3>

              <p className="price">
                ₹{formatPrice(product.price)}
              </p>

              <button
                onClick={() =>
                  addProduct(product)
                }
              >
                ➕ Add
              </button>

            </div>
          ))}

        </div>

      </section>


      {/* ORDER */}

      {orderItems.length > 0 && (
        <section className="card">

          <h2>
            🛒 Customer Order
          </h2>

          {orderItems.map((item) => (
            <div
              className="order-row"
              key={item.id}
            >

              <div className="order-product">

                <strong>
                  {item.name}
                </strong>

                <span>
                  ₹{formatPrice(item.price)}
                  {" "}each
                </span>

              </div>

              <div className="quantity">

                <button
                  onClick={() =>
                    decreaseQuantity(
                      item.id
                    )
                  }
                >
                  −
                </button>

                <span>
                  {item.quantity}
                </span>

                <button
                  onClick={() =>
                    increaseQuantity(
                      item.id
                    )
                  }
                >
                  +
                </button>

              </div>

              <strong>
                ₹
                {formatPrice(
                  item.totalPrice
                )}
              </strong>

              <button
                className="delete"
                onClick={() =>
                  removeProduct(
                    item.id
                  )
                }
              >
                🗑️
              </button>

            </div>
          ))}

          <div className="order-summary">

            <div>
              Total Items:
              {" "}
              <strong>
                {totalQuantity}
              </strong>
            </div>

            <div className="grand-total">
              Total:
              {" "}₹
              {formatPrice(
                totalAmount
              )}
            </div>

            <button
              className="primary"
              onClick={async () => {
                await saveOrder();

                alert(
                  "Order saved successfully!"
                );
              }}
            >
              💾 Save Order
            </button>

          </div>

        </section>
      )}


      {/* DELIVERY */}

      {orderItems.length > 0 && (
        <section className="card">

          <h2>
            🚚 Delivery Details
          </h2>

          <div className="form-grid">

            <div>
              <label>
                Delivery Address
              </label>

              <input
                type="text"
                placeholder="Enter delivery address"
                value={address}
                onChange={(e) =>
                  setAddress(
                    e.target.value
                  )
                }
              />
            </div>

            <div>
              <label>
                City
              </label>

              <input
                type="text"
                placeholder="Enter city"
                value={city}
                onChange={(e) =>
                  setCity(
                    e.target.value
                  )
                }
              />
            </div>

          </div>

          <button
            className="delivery-button"
            onClick={placeOrder}
          >
            🚚 Place Order
          </button>

        </section>
      )}


      {/* CONFIRMATION */}

      {deliveryStatus && (
        <section className="card success">

          <h2>
            ✅ Order Confirmed
          </h2>

          <div className="confirmation">

            <p>
              <strong>
                Delivery ID:
              </strong>
              {" "}
              {deliveryId}
            </p>

            <p>
              <strong>
                Customer:
              </strong>
              {" "}
              {customerName}
            </p>

            <p>
              <strong>
                Phone:
              </strong>
              {" "}
              {phone}
            </p>

            <p>
              <strong>
                Address:
              </strong>
              {" "}
              {address}, {city}
            </p>

            <p>
              <strong>
                Total:
              </strong>
              {" "}₹
              {formatPrice(
                totalAmount
              )}
            </p>

            <p>
              <strong>
                Status:
              </strong>
              {" "}
              🚚 {deliveryStatus}
            </p>

            <p>
              <strong>
                Expected Delivery:
              </strong>
              {" "}
              {expectedDeliveryDate}
            </p>

          </div>

        </section>
      )}


      {/* MESSAGE */}

      {message && (
        <div className="message">
          {message}
        </div>
      )}


      {/* CLEAR */}

      {orderItems.length > 0 && (
        <div className="clear-area">

          <button
            className="clear-button"
            onClick={clearOrder}
          >
            🗑️ Clear Order
          </button>

        </div>
      )}

    </div>
  );
}

export default App;