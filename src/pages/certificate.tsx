import React from 'react';

interface InternData {
  name: string;
  domain: string;
  gender: string;
  certNumber: string;
}

interface CommonDates {
  currentDate: string;
  startDate: string;
  endDate: string;
}

interface CertificateProps {
  intern: InternData;
  commonDates: CommonDates;
}

const Certificate: React.FC<CertificateProps> = ({ intern, commonDates }) => {
  const normalizeString = (s: string | number | undefined): string => {
    return (s || '').toString().trim();
  };

  const parseGender = (raw: string): string => {
    const g = normalizeString(raw).toLowerCase();
    if (['male', 'm', 'man', 'boy'].includes(g)) return 'male';
    if (['female', 'f', 'woman', 'girl'].includes(g)) return 'female';
    if (!g) return 'unknown';
    return 'other';
  };

  const getPronouns = (gender: string) => {
    switch (gender) {
      case 'male': return { subj: 'he', obj: 'him', possAdj: 'his', capSubj: 'He', capPossAdj: 'His' };
      case 'female': return { subj: 'she', obj: 'her', possAdj: 'her', capSubj: 'She', capPossAdj: 'Her' };
      default: return { subj: 'they', obj: 'them', possAdj: 'their', capSubj: 'They', capPossAdj: 'Their' };
    }
  };

  const formatDateForDisplay = (dateStr: string): string => {
    if (!dateStr) return '';
    const date = new Date(dateStr + 'T00:00:00');
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  const getDomainContent = (name: string, domain: string, startDate: string, endDate: string, gender: string) => {
    const pr = getPronouns(gender);
    const d = normalizeString(domain).toLowerCase();

    let domainName = domain;
    let domainContent = '';

    if (d.includes('web')) {
      domainName = 'Web Development';
      domainContent = `showcased remarkable proficiency in designing and developing dynamic, user-friendly, and responsive web interfaces, significantly enhancing our digital presence. ${pr.capPossAdj} ability to integrate modern frameworks and optimize performance was crucial in delivering impactful solutions.`;
    } else if (d.includes('ros')) {
      domainName = 'ROS Development';
      domainContent = `showcased remarkable proficiency in ROS development and simulation, significantly contributing to the design and optimization of advanced robotic systems. ${pr.capPossAdj} determination to tackle technical challenges and ${pr.possAdj} enthusiasm for exploring innovative solutions were crucial in achieving key project milestones.`;
    } else if (d.includes('ai') || d.includes('artificial') || d.includes('ml') || d.includes('machine')) {
      domainName = 'AI Development';
      domainContent = `showcased remarkable proficiency in building intelligent solutions using machine learning and artificial intelligence. ${pr.capSubj} contributed to data preprocessing, model development, evaluation, and the integration of AI modules into robotic workflows, adding significant value to our projects.`;
    } else if (d.includes('cad') || d.includes('design') || d.includes('mechanical')) {
      domainName = 'CAD Designing';
      domainContent = `showcased remarkable proficiency in 3D modeling, mechanical design, and CAD simulations, significantly contributing to the structural development and optimization of robotic systems. ${pr.capPossAdj} precision, creativity, and attention to detail enabled the design of reliable, manufacturable components.`;
    } else {
      domainContent = `displayed strong technical proficiency and an eagerness to tackle complex challenges, contributing meaningfully to the design, development, and optimization of our systems and processes.`;
    }

    return {
      domainName,
      content: `This is to recognize ${name} for ${pr.possAdj} outstanding dedication, skills, and contributions as a online intern in ${domainName} at Karthikesh Robotics Private Limited during the period from ${startDate} to ${endDate}.

During this internship, ${name} ${domainContent}

${pr.capSubj} consistently demonstrated strong communication skills, adaptability, and a keen willingness to learn from experienced colleagues, making ${pr.obj} a valuable member of the team. ${pr.capPossAdj} proactive attitude, combined with excellent problem-solving capabilities, played a vital role in the overall success of our projects.

We extend our sincere appreciation for ${pr.possAdj} hard work and commitment. ${pr.capPossAdj} practical expertise and passion for ${domainName} will undoubtedly contribute to ${pr.possAdj} continued growth and success in the field.`
    };
  };

  const formattedCurrentDate = formatDateForDisplay(commonDates.currentDate);
  const formattedStartDate = formatDateForDisplay(commonDates.startDate);
  const formattedEndDate = formatDateForDisplay(commonDates.endDate);
  const genderParsed = parseGender(intern.gender);

  const { domainName, content } = getDomainContent(
    intern.name,
    intern.domain,
    formattedStartDate,
    formattedEndDate,
    genderParsed
  );

  return (
    <div
      className="w-[800px] bg-white relative mx-auto"
      style={{
        fontFamily: 'Arial, sans-serif',
        minHeight: '1000px',
        display: 'flex',
        flexDirection: 'column'
      }}
    >
      {/* Logo watermark in background */}
      <img
        src="/logo.png"
        alt="Logo Watermark"
        className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 opacity-5 w-[400px] h-[400px] pointer-events-none select-none"
        style={{ zIndex: 1 }}
        onError={(e) => {
          e.currentTarget.style.display = 'none';
        }}
      />

      {/* Header */}
      <div
        style={{
          backgroundColor: '#27798f',
          height: '120px',
          position: 'relative',
          zIndex: 20,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-end',
          paddingRight: '32px',
          overflow: 'hidden'
        }}
      >
        {/* Decorative elements */}
        <div
          style={{
            position: 'absolute',
            top: '-30%',
            left: '-15%',
            width: '300px',
            height: '300px',
            backgroundColor: 'white',
            opacity: 0.08,
            transform: 'rotate(45deg)'
          }}
        ></div>
        <div
          style={{
            position: 'absolute',
            top: '-20%',
            left: '-10%',
            width: '250px',
            height: '250px',
            backgroundColor: 'white',
            opacity: 0.05,
            transform: 'rotate(45deg)'
          }}
        ></div>

        {/* Logo section */}
        <div style={{ position: 'relative', zIndex: 30 }}>
          <img
            src="/logo1.png"
            alt="KarthiKesh Robotics Logo"
            style={{
              width: '140px',
              height: 'auto',
              filter: 'brightness(0) invert(1)'
            }}
            onError={(e) => {
              const fallback = document.createElement('div');
              fallback.style.width = '140px';
              fallback.style.height = '80px';
              fallback.style.backgroundColor = 'white';
              fallback.style.display = 'flex';
              fallback.style.alignItems = 'center';
              fallback.style.justifyContent = 'center';
              fallback.style.fontWeight = 'bold';
              fallback.style.fontSize = '24px';
              fallback.style.borderRadius = '4px';
              fallback.style.color = '#27798f';
              fallback.textContent = 'KKR';
              e.currentTarget.parentNode?.replaceChild(fallback, e.currentTarget);
            }}
          />
        </div>
      </div>

      {/* Gold header line */}
      <div
        style={{
          height: '8px',
          background: 'linear-gradient(to right, #D4AF37, #F1C40F)',
          zIndex: 20
        }}
      ></div>

      {/* Main Content - This will expand to fill available space */}
      <div
        style={{
          flex: 1,
          padding: '28px 40px', // Slightly reduced padding
          zIndex: 20,
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          minHeight: '650px' // Reduced to make room for footer
        }}
      >
        <div>
          {/* Date */}
          <div style={{
            textAlign: 'right',
            fontSize: '14px',
            fontWeight: 'bold',
            marginBottom: '24px',
            color: 'black'
          }}>
            {formattedCurrentDate}
          </div>

          {/* Certificate Title */}
          <div style={{ textAlign: 'center' }}>
            <h1 style={{
              color: '#27798f',
              fontSize: '38px',
              fontWeight: 'bold',
              marginBottom: '24px',
              letterSpacing: '2px',
              margin: '0 0 24px 0'
            }}>
              CERTIFICATE OF INTERNSHIP
            </h1>
            <h2 style={{
              color: 'black',
              fontSize: '16px',
              fontWeight: 'bold',
              marginBottom: '32px',
              margin: '0 0 32px 0'
            }}>
              TO WHOMEVER IT MAY CONCERN
            </h2>
          </div>

          {/* Intern label and name */}
          <div style={{ marginBottom: '32px' }}>
            <div style={{ color: '#666', fontSize: '14px', marginBottom: '4px' }}>Intern</div>
            <div style={{ color: 'black', fontSize: '18px', fontWeight: 'bold' }}>{intern.name}</div>
          </div>

          {/* Letter body */}
          <div style={{
            color: 'black',
            fontSize: '14px',
            lineHeight: '1.8',
            marginBottom: '32px',
            textAlign: 'justify'
          }}>
            {content.split('\n\n').map((paragraph, index) => (
              <p key={index} style={{ margin: '0 0 20px 0' }}>{paragraph}</p>
            ))}
          </div>
        </div>

        {/* Footer Content Block */}
        <div>
          {/* Certificate Number */}
          <div style={{ marginTop: '12px', marginBottom: '16px' }}>
            <div style={{ color: '#666', fontSize: '14px', marginBottom: '4px' }}>Certificate No:</div>
            <div style={{ color: 'black', fontSize: '16px', fontWeight: 'bold' }}>{intern.certNumber}</div>
          </div>

          {/* Signature Section */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            marginTop: '20px', // Significantly reduced
            marginBottom: '8px' // Much smaller bottom margin
          }}>
            <div style={{ textAlign: 'left' }}>
              <div style={{
                width: '180px',
                height: '45px',
                position: 'relative',
                marginBottom: '4px',
                borderBottom: '2px solid black',
                display: 'flex',
                alignItems: 'flex-end',
                justifyContent: 'flex-start'
              }}>
                <img
                  src="/sign.png"
                  alt="Signature"
                  style={{
                    maxWidth: '300px',
                    maxHeight: '100px',
                    marginBottom: '2px'
                  }}
                  onError={(e) => {
                    const fallback = document.createElement('div');
                    fallback.style.fontStyle = 'italic';
                    fallback.style.fontSize = '22px';
                    fallback.style.color = 'black';
                    fallback.style.marginBottom = '2px';
                    fallback.style.fontFamily = 'cursive';
                    fallback.textContent = 'Karthikesh I G';
                    e.currentTarget.parentNode?.replaceChild(fallback, e.currentTarget);
                  }}
                />
              </div>
              <div style={{ color: 'black', fontWeight: 'bold', fontSize: '12px', marginBottom: '2px' }}>
                KARTHIKESH I G
              </div>
              <div style={{ color: '#666', fontSize: '11px' }}>CEO & FOUNDER</div>
            </div>

            <img
              src="/seal.png"
              alt="Company Seal"
              style={{
                width: '120px',
                height: '120px',
                marginRight: '32px'
              }}
              onError={(e) => {
                const fallback = document.createElement('div');
                fallback.style.width = '120px';
                fallback.style.height = '120px';
                fallback.style.marginRight = '32px';
                fallback.style.borderRadius = '50%';
                fallback.style.display = 'flex';
                fallback.style.alignItems = 'center';
                fallback.style.justifyContent = 'center';
                fallback.style.color = 'white';
                fallback.style.fontWeight = 'bold';
                fallback.style.fontSize = '28px';
                fallback.style.backgroundColor = '#27798f';
                fallback.textContent = 'SEAL';
                e.currentTarget.parentNode?.replaceChild(fallback, e.currentTarget);
              }}
            />
          </div>
        </div>
      </div>

      {/* Company Info - Moved up */}
      <div style={{
        textAlign: 'center',
        fontSize: '11px',
        color: 'black',
        lineHeight: '1.2',
        padding: '8px 32px', // Reduced top/bottom padding
        backgroundColor: 'white',
        zIndex: 20
      }}>
        <div><strong>KARTHIKESH ROBOTICS PRIVATE LIMITED</strong></div>
        <div><strong>Registered Office: 18-B-Manjanakkara Street, South Gate, Madurai - 625001, Tamil Nadu</strong></div>
        <div><strong>CIN: U26109TN2024PTC168771</strong></div>
      </div>

      {/* Gold bar */}
      <div style={{
        height: '4px', // Reduced height
        background: 'linear-gradient(to right, #F1C40F, #F39C12)',
        zIndex: 20,
        marginTop: '28px'
      }}></div>

      {/* Footer Bar - Push down to bottom edge */}
      <div
        style={{
          backgroundColor: '#27798f',
          color: 'white',
          padding: '10px 50px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: '12px',
          fontWeight: 'bold',
          zIndex: 30,
          minHeight: '45px',
          boxSizing: 'border-box',
          marginTop: '0px' // Added small margin to push footer down slightly
        }}
      >

      </div>
    </div>
  );
};

export default Certificate;
